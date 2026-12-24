-- One rating (of five reactions) per shared reel, given through a share link
-- (`/share/<slug>`) by a signed-in or an anonymous reader. It can be changed,
-- never added twice: one row per account and reel, and for anonymous readers one
-- per device session and reel (a random id the browser made, no personal data).
--
-- Nobody writes the table directly: all writes go through
-- `knowledge_share_rating_set`, which re-checks that the reel is inside the open
-- link (password, lock and time limit honoured) and rate limits.
-- Who reads: the reader (own rows) and the owner of the reel (all rows).

create table public.knowledge_share_ratings (
  id uuid not null default gen_random_uuid() primary key,
  reel_owner uuid not null,
  reel_id uuid not null,
  -- Set when the reader was signed in; null for an anonymous visitor.
  user_id uuid references auth.users (id) on delete cascade,
  -- Random hex made by the browser (24 bytes), one per device.
  session_id text not null check (session_id ~ '^[0-9a-f]{48}$'),
  category text not null
    check (category in ('perfect', 'good', 'decent', 'bad', 'ugly')),
  rated_at timestamptz not null default now(),
  foreign key (reel_owner, reel_id)
    references public.knowledge_reels (user_id, id) on delete cascade
);
create unique index knowledge_share_ratings_user_idx
  on public.knowledge_share_ratings (user_id, reel_id)
  where user_id is not null;
create unique index knowledge_share_ratings_session_idx
  on public.knowledge_share_ratings (session_id, reel_id)
  where user_id is null;
create index knowledge_share_ratings_session_time_idx
  on public.knowledge_share_ratings (session_id, rated_at);
create index knowledge_share_ratings_reel_idx
  on public.knowledge_share_ratings (reel_owner, reel_id, rated_at);

alter table public.knowledge_share_ratings enable row level security;

create policy knowledge_share_ratings_read on public.knowledge_share_ratings
  for select to authenticated
  using (
    user_id = (select auth.uid()) or reel_owner = (select auth.uid())
  );

-- Read only through the API; there is no insert, update or delete policy.
revoke all on table public.knowledge_share_ratings from public, anon, authenticated;
grant select on public.knowledge_share_ratings to authenticated;

-- The caller's ratings of `p_reels`: the account's when signed in (else what
-- this device rated before signing in), for an anonymous caller the device's.
create function public.knowledge_share_rating_read(
  p_reels uuid[], p_session text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_ratings jsonb;
begin
  if p_session is null or p_session !~ '^[0-9a-f]{48}$'
     or p_reels is null or cardinality(p_reels) > 5000 then
    return jsonb_build_object('outcome', 'invalid');
  end if;

  select coalesce(jsonb_object_agg(d.reel_id, d.category), '{}'::jsonb)
  into v_ratings
  from (
    select distinct on (x.reel_id) x.reel_id, x.category
    from public.knowledge_share_ratings x
    where x.reel_id = any (p_reels)
      and case when v_user is not null
        then x.user_id = v_user
          or (x.user_id is null and x.session_id = p_session)
        else x.session_id = p_session end
    -- Own account first, then the anonymous row, then the newest.
    order by x.reel_id, (x.user_id = v_user) desc nulls last,
      (x.user_id is null) desc, x.rated_at desc
  ) d;

  return jsonb_build_object('outcome', 'ok', 'ratings', v_ratings);
end;
$$;
revoke all on function public.knowledge_share_rating_read(uuid[], text) from public;
grant execute on function public.knowledge_share_rating_read(uuid[], text)
  to anon, authenticated;

-- Rates one reel of an open link, or changes the caller's rating of it.
-- Signing in takes over the device's anonymous rating; signing out does not
-- allow a second one (`rated_on_account`).
-- Rate limit of new ratings: 600 per device session per hour, 3000 anonymous
-- per reel per hour.
create function public.knowledge_share_rating_set(
  p_reel uuid,
  p_category text,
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
  v_id uuid;
begin
  if p_session is null or p_session !~ '^[0-9a-f]{48}$'
     or p_category is null
     or p_category not in ('perfect', 'good', 'decent', 'bad', 'ugly')
     or p_slug is null then
    return jsonb_build_object('outcome', 'invalid');
  end if;

  -- The reachability check of exams: it is about the reel and the link.
  v_access := public.knowledge_exam_access(p_reel, p_slug, p_password);
  if v_access ->> 'outcome' <> 'ok' then
    return v_access;
  end if;
  v_owner := (v_access ->> 'owner')::uuid;

  -- Device first, then account: the same order for every caller.
  perform pg_advisory_xact_lock(hashtextextended(p_session, 4));
  if v_user is not null then
    perform pg_advisory_xact_lock(hashtextextended(v_user::text, 4));
  end if;

  select x.id into v_id
  from public.knowledge_share_ratings x
  where x.reel_id = p_reel
    and case when v_user is not null
      then x.user_id = v_user
      else x.user_id is null and x.session_id = p_session end;

  -- Signed in for the first time on this device: the anonymous rating is theirs.
  if v_id is null and v_user is not null then
    select x.id into v_id
    from public.knowledge_share_ratings x
    where x.reel_id = p_reel and x.user_id is null
      and x.session_id = p_session;
  end if;

  if v_id is not null then
    update public.knowledge_share_ratings
    set category = p_category, user_id = v_user
    where id = v_id;
    return jsonb_build_object('outcome', 'ok');
  end if;

  if v_user is null and exists (
    select 1 from public.knowledge_share_ratings x
    where x.reel_id = p_reel and x.session_id = p_session
  ) then
    return jsonb_build_object('outcome', 'rated_on_account');
  end if;

  if (select count(*) from public.knowledge_share_ratings
      where session_id = p_session
        and rated_at > now() - interval '1 hour') >= 600
     or (select count(*) from public.knowledge_share_ratings
         where reel_owner = v_owner and reel_id = p_reel and user_id is null
           and rated_at > now() - interval '1 hour') >= 3000 then
    return jsonb_build_object('outcome', 'rate_limited', 'retryAfter', 3600);
  end if;

  insert into public.knowledge_share_ratings (
    reel_owner, reel_id, user_id, session_id, category
  ) values (v_owner, p_reel, v_user, p_session, p_category);

  return jsonb_build_object('outcome', 'ok');
end;
$$;
revoke all on function public.knowledge_share_rating_set(
  uuid, text, text, text, text
) from public;
grant execute on function public.knowledge_share_rating_set(
  uuid, text, text, text, text
) to anon, authenticated;
