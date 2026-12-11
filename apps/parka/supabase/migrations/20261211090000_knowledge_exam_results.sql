-- Exam results of the knowledge module (an `exam` block in a reel).
--
-- Who writes: a signed-in user (result goes to the account) or an anonymous
-- visitor of a shared link (result goes to a random device session id the
-- browser made; no personal data). Nobody writes the table directly: all
-- writes go through `knowledge_exam_submit`, which re-checks that the exam
-- exists in the reel, that the reel is reachable (own reel, or inside an open
-- share link: password, lock and time limit are honoured), the attempts limit
-- read from the reel body itself, and a rate limit per device session.
-- Who reads: the taker (own rows) and the owner of the reel (all rows).

create table public.knowledge_exam_results (
  id uuid not null default gen_random_uuid() primary key,
  reel_owner uuid not null,
  reel_id uuid not null,
  -- Position of the exam among the `exam` blocks of the reel, from 0.
  exam_index smallint not null check (exam_index between 0 and 49),
  -- Set when the taker was signed in; null for an anonymous visitor.
  user_id uuid references auth.users (id) on delete cascade,
  -- Random hex made by the browser (24 bytes), one per device.
  session_id text not null check (session_id ~ '^[0-9a-f]{48}$'),
  attempt smallint not null check (attempt between 1 and 10),
  score smallint not null check (score >= 0),
  total smallint not null check (total between 1 and 100),
  duration_ms integer not null check (duration_ms between 0 and 14400000),
  timed_out boolean not null default false,
  created_at timestamptz not null default now(),
  constraint knowledge_exam_results_score_max check (score <= total),
  foreign key (reel_owner, reel_id)
    references public.knowledge_reels (user_id, id) on delete cascade
);
create unique index knowledge_exam_results_user_attempt_idx
  on public.knowledge_exam_results (user_id, reel_id, exam_index, attempt)
  where user_id is not null;
create unique index knowledge_exam_results_session_attempt_idx
  on public.knowledge_exam_results (session_id, reel_id, exam_index, attempt)
  where user_id is null;
create index knowledge_exam_results_session_time_idx
  on public.knowledge_exam_results (session_id, created_at);
create index knowledge_exam_results_reel_idx
  on public.knowledge_exam_results (reel_owner, reel_id, created_at);

alter table public.knowledge_exam_results enable row level security;

create policy knowledge_exam_results_read on public.knowledge_exam_results
  for select to authenticated
  using (
    user_id = (select auth.uid()) or reel_owner = (select auth.uid())
  );

-- Read only through the API; there is no insert, update or delete policy.
revoke all on table public.knowledge_exam_results from public, anon, authenticated;
grant select on public.knowledge_exam_results to authenticated;

-- Attempts allowed by the n-th `exam` block of a reel body (0-based), capped at 10;
-- null when the reel has no such block or its header has no valid `attempts:`.
create function public.knowledge_exam_limit(p_body text, p_exam integer)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_line text;
  v_fence text;
  v_open text;
  v_found integer := -1;
  v_in boolean := false;
  v_attempts integer;
  v_m text[];
begin
  foreach v_line in array string_to_array(replace(coalesce(p_body, ''), E'\r', ''), E'\n')
  loop
    v_m := regexp_match(v_line, '^[ \t]*(`{3,}|~{3,})[ \t]*([A-Za-z0-9_+-]*)[^`]*$');
    if not v_in then
      if v_m is not null and lower(v_m[2]) = 'exam' then
        v_in := true;
        v_fence := v_m[1];
        v_found := v_found + 1;
      elsif v_m is not null then
        -- any other fenced block: skip its content so an `exam` inside is not read
        v_open := v_m[1];
        v_in := true;
        v_fence := v_m[1];
      end if;
    elsif v_line ~ ('^[ \t]*' || case when left(v_fence, 1) = '`' then '`' else '~' end
                    || '{' || char_length(v_fence) || ',}[ \t]*$') then
      v_in := false;
      v_open := null;
    elsif v_found = p_exam and v_open is null then
      v_attempts := coalesce(
        substring(v_line from '^[ \t]*[Aa][Tt][Tt][Ee][Mm][Pp][Tt][Ss][ \t]*:[ \t]*([0-9]{1,4})[ \t]*$')::integer,
        v_attempts
      );
    end if;
  end loop;
  return case when v_found >= p_exam then least(10, v_attempts) end;
end;
$$;
revoke all on function public.knowledge_exam_limit(text, integer) from public;

-- Can the caller reach this reel? Own reel (p_slug null, signed in), or a reel
-- inside a share link. A link with a password needs it here too and shares the
-- failed-attempt counter and the lock with `knowledge_share_open`, so this is
-- no way around them. Views are never counted. Internal: nobody calls it directly.
create function public.knowledge_exam_access(
  p_reel uuid, p_slug text, p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  s public.knowledge_shares%rowtype;
  v_owner uuid;
  v_body text;
begin
  if p_slug is null then
    if v_user is null then
      return jsonb_build_object('outcome', 'not_found');
    end if;
    select r.user_id, r.body into v_owner, v_body
    from public.knowledge_reels r
    where r.user_id = v_user and r.id = p_reel;
    if not found then
      return jsonb_build_object('outcome', 'not_found');
    end if;
    return jsonb_build_object('outcome', 'ok', 'owner', v_owner, 'body', v_body);
  end if;

  if v_slug !~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$' then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  select * into s from public.knowledge_shares where slug = v_slug for update;
  if not found then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if s.expires_at is not null and s.expires_at <= now() then
    return jsonb_build_object('outcome', 'expired');
  end if;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object(
      'outcome', 'locked',
      'retryAfter', ceil(extract(epoch from (s.locked_until - now())))::integer
    );
  end if;
  if s.password_hash is not null then
    if p_password is null or p_password = '' or char_length(p_password) > 200 then
      return jsonb_build_object('outcome', 'password_required');
    end if;
    if extensions.crypt(p_password, s.password_hash) <> s.password_hash then
      if s.failed_attempts + 1 >= 5 then
        update public.knowledge_shares
        set failed_attempts = 0, locked_until = now() + interval '5 minutes'
        where user_id = s.user_id and id = s.id;
      else
        update public.knowledge_shares
        set failed_attempts = failed_attempts + 1
        where user_id = s.user_id and id = s.id;
      end if;
      return jsonb_build_object('outcome', 'wrong_password');
    end if;
  end if;

  select r.user_id, r.body into v_owner, v_body
  from public.knowledge_reels r
  join public.knowledge_topics t on t.user_id = r.user_id and t.id = r.topic_id
  where r.user_id = s.user_id and r.id = p_reel
    and exists (
      select 1 from public.knowledge_share_items i
      where i.user_id = s.user_id and i.share_id = s.id
        and (i.reel_id = r.id or i.topic_id = t.id or i.catalog_id = t.catalog_id)
    );
  if not found then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  return jsonb_build_object('outcome', 'ok', 'owner', v_owner, 'body', v_body);
end;
$$;
revoke all on function public.knowledge_exam_access(uuid, text, text) from public;

-- Attempts used so far and the best result, for the signed-in caller (account)
-- or else for the device session. Never raises: the outcome says what happened.
create function public.knowledge_exam_attempts(
  p_reel uuid,
  p_exam integer,
  p_session text,
  p_slug text default null,
  p_password text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_access jsonb;
  v_max integer;
  v_used integer;
  v_best jsonb;
begin
  if p_session is null or p_session !~ '^[0-9a-f]{48}$'
     or p_exam is null or p_exam not between 0 and 49 then
    return jsonb_build_object('outcome', 'invalid');
  end if;
  v_access := public.knowledge_exam_access(p_reel, p_slug, p_password);
  if v_access ->> 'outcome' <> 'ok' then
    return v_access;
  end if;
  v_max := public.knowledge_exam_limit(v_access ->> 'body', p_exam);
  if v_max is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  select count(*)::integer,
    (array_agg(jsonb_build_object('score', score, 'total', total)
      order by score::numeric / total desc, attempt))[1]
  into v_used, v_best
  from public.knowledge_exam_results x
  where x.reel_id = p_reel and x.exam_index = p_exam
    and case when v_user is not null
      then x.user_id = v_user
      else x.user_id is null and x.session_id = p_session end;

  return jsonb_build_object(
    'outcome', 'ok',
    'attemptsUsed', v_used,
    'maxAttempts', v_max,
    'best', v_best
  );
end;
$$;
revoke all on function public.knowledge_exam_attempts(uuid, integer, text, text, text)
  from public;
grant execute on function public.knowledge_exam_attempts(uuid, integer, text, text, text)
  to anon, authenticated;

-- Saves one finished attempt. The attempt number is counted here, never sent.
-- Rate limit: 30 saves per device session per hour, 600 anonymous saves per reel per hour.
create function public.knowledge_exam_submit(
  p_reel uuid,
  p_exam integer,
  p_session text,
  p_slug text,
  p_password text,
  p_score integer,
  p_total integer,
  p_duration_ms integer,
  p_timed_out boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_access jsonb;
  v_max integer;
  v_used integer;
begin
  if p_session is null or p_session !~ '^[0-9a-f]{48}$'
     or p_exam is null or p_exam not between 0 and 49
     or p_total is null or p_total not between 1 and 100
     or p_score is null or p_score not between 0 and p_total
     or p_duration_ms is null or p_duration_ms not between 0 and 14400000 then
    return jsonb_build_object('outcome', 'invalid');
  end if;

  v_access := public.knowledge_exam_access(p_reel, p_slug, p_password);
  if v_access ->> 'outcome' <> 'ok' then
    return v_access;
  end if;
  v_max := public.knowledge_exam_limit(v_access ->> 'body', p_exam);
  if v_max is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    coalesce(v_user::text, p_session) || ':' || p_reel::text || ':' || p_exam::text, 2));

  if (select count(*) from public.knowledge_exam_results
      where session_id = p_session and created_at > now() - interval '1 hour') >= 30
     or (select count(*) from public.knowledge_exam_results
         where reel_id = p_reel and user_id is null
           and created_at > now() - interval '1 hour') >= 600 then
    return jsonb_build_object('outcome', 'rate_limited', 'retryAfter', 3600);
  end if;

  select count(*)::integer into v_used
  from public.knowledge_exam_results x
  where x.reel_id = p_reel and x.exam_index = p_exam
    and case when v_user is not null
      then x.user_id = v_user
      else x.user_id is null and x.session_id = p_session end;
  if v_used >= v_max then
    return jsonb_build_object(
      'outcome', 'attempts_exhausted', 'attemptsUsed', v_used, 'maxAttempts', v_max
    );
  end if;

  insert into public.knowledge_exam_results (
    reel_owner, reel_id, exam_index, user_id, session_id,
    attempt, score, total, duration_ms, timed_out
  ) values (
    (v_access ->> 'owner')::uuid, p_reel, p_exam, v_user, p_session,
    v_used + 1, p_score, p_total, p_duration_ms, coalesce(p_timed_out, false)
  );

  return jsonb_build_object(
    'outcome', 'ok',
    'attempt', v_used + 1,
    'attemptsUsed', v_used + 1,
    'maxAttempts', v_max,
    'savedTo', case when v_user is null then 'device' else 'account' end
  );
end;
$$;
revoke all on function public.knowledge_exam_submit(
  uuid, integer, text, text, text, integer, integer, integer, boolean
) from public;
grant execute on function public.knowledge_exam_submit(
  uuid, integer, text, text, text, integer, integer, integer, boolean
) to anon, authenticated;
