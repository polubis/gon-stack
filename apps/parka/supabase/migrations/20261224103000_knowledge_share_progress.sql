-- "Reel finished" marks made through a share link (`/share/<slug>`), saved the
-- same way as exam results: a signed-in reader to the account, an anonymous one
-- to the random device session id the browser made (no personal data).
-- The owner of the reel reading their own link writes the normal
-- `knowledge_reel_progress`, so the app and the link show the same state.
--
-- Nobody writes the table directly: all writes go through
-- `knowledge_share_progress_set`, which re-checks that the reel is inside the
-- open link (password, lock and time limit honoured) and rate limits.
-- Who reads: the reader (own rows) and the owner of the reel (all rows).

create table public.knowledge_share_progress (
  id uuid not null default gen_random_uuid() primary key,
  reel_owner uuid not null,
  reel_id uuid not null,
  -- Set when the reader was signed in; null for an anonymous visitor.
  user_id uuid references auth.users (id) on delete cascade,
  -- Random hex made by the browser (24 bytes), one per device.
  session_id text not null check (session_id ~ '^[0-9a-f]{48}$'),
  completed_at timestamptz not null default now(),
  foreign key (reel_owner, reel_id)
    references public.knowledge_reels (user_id, id) on delete cascade
);
create unique index knowledge_share_progress_user_idx
  on public.knowledge_share_progress (user_id, reel_id)
  where user_id is not null;
create unique index knowledge_share_progress_session_idx
  on public.knowledge_share_progress (session_id, reel_id)
  where user_id is null;
create index knowledge_share_progress_session_time_idx
  on public.knowledge_share_progress (session_id, completed_at);
create index knowledge_share_progress_reel_idx
  on public.knowledge_share_progress (reel_owner, reel_id, completed_at);

alter table public.knowledge_share_progress enable row level security;

create policy knowledge_share_progress_read on public.knowledge_share_progress
  for select to authenticated
  using (
    user_id = (select auth.uid()) or reel_owner = (select auth.uid())
  );

-- Read only through the API; there is no insert, update or delete policy.
revoke all on table public.knowledge_share_progress from public, anon, authenticated;
grant select on public.knowledge_share_progress to authenticated;

-- Which of `p_reels` the caller has finished: the account when signed in, else
-- the device session. Only the caller's own marks are ever returned.
create function public.knowledge_share_progress_read(
  p_reels uuid[], p_session text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_done jsonb;
begin
  if p_session is null or p_session !~ '^[0-9a-f]{48}$'
     or p_reels is null or cardinality(p_reels) > 5000 then
    return jsonb_build_object('outcome', 'invalid');
  end if;

  select coalesce(jsonb_agg(d.reel_id), '[]'::jsonb) into v_done
  from (
    select x.reel_id
    from public.knowledge_share_progress x
    where x.reel_id = any (p_reels)
      and case when v_user is not null
        then x.user_id = v_user
        else x.user_id is null and x.session_id = p_session end
    union
    select p.reel_id
    from public.knowledge_reel_progress p
    where p.user_id = v_user and p.reel_id = any (p_reels)
  ) d;

  return jsonb_build_object(
    'outcome', 'ok',
    'done', v_done,
    'savedTo', case when v_user is null then 'device' else 'account' end
  );
end;
$$;
revoke all on function public.knowledge_share_progress_read(uuid[], text) from public;
grant execute on function public.knowledge_share_progress_read(uuid[], text)
  to anon, authenticated;

-- Marks one reel of an open link finished or not; repeating it is safe.
-- Rate limit of new anonymous or foreign marks: 600 per device session per hour,
-- 3000 anonymous per reel per hour.
create function public.knowledge_share_progress_set(
  p_reel uuid,
  p_done boolean,
  p_session text,
  p_slug text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_access jsonb;
  v_owner uuid;
  v_saved text := case when v_user is null then 'device' else 'account' end;
begin
  -- A link is required: own reels in the app use the regular progress.
  if p_session is null or p_session !~ '^[0-9a-f]{48}$'
     or p_done is null or p_slug is null then
    return jsonb_build_object('outcome', 'invalid');
  end if;

  -- The reachability check of exams: it is about the reel and the link.
  v_access := public.knowledge_exam_access(p_reel, p_slug, p_password);
  if v_access ->> 'outcome' <> 'ok' then
    return v_access;
  end if;
  v_owner := (v_access ->> 'owner')::uuid;

  if v_user = v_owner then
    if p_done then
      insert into public.knowledge_reel_progress (user_id, reel_id)
      values (v_user, p_reel)
      on conflict (user_id, reel_id) do nothing;
    else
      delete from public.knowledge_reel_progress
      where user_id = v_user and reel_id = p_reel;
    end if;
  elsif not p_done then
    delete from public.knowledge_share_progress x
    where x.reel_id = p_reel
      and case when v_user is not null
        then x.user_id = v_user
        else x.user_id is null and x.session_id = p_session end;
  else
    perform pg_advisory_xact_lock(
      hashtextextended(coalesce(v_user::text, p_session), 3));

    if not exists (
      select 1 from public.knowledge_share_progress x
      where x.reel_id = p_reel
        and case when v_user is not null
          then x.user_id = v_user
          else x.user_id is null and x.session_id = p_session end
    ) then
      if (select count(*) from public.knowledge_share_progress
          where session_id = p_session
            and completed_at > now() - interval '1 hour') >= 600
         or (select count(*) from public.knowledge_share_progress
             where reel_owner = v_owner and reel_id = p_reel and user_id is null
               and completed_at > now() - interval '1 hour') >= 3000 then
        return jsonb_build_object('outcome', 'rate_limited', 'retryAfter', 3600);
      end if;

      insert into public.knowledge_share_progress (
        reel_owner, reel_id, user_id, session_id
      ) values (v_owner, p_reel, v_user, p_session);
    end if;
  end if;

  return jsonb_build_object('outcome', 'ok', 'savedTo', v_saved);
end;
$$;
revoke all on function public.knowledge_share_progress_set(
  uuid, boolean, text, text, text
) from public;
grant execute on function public.knowledge_share_progress_set(
  uuid, boolean, text, text, text
) to anon, authenticated;
