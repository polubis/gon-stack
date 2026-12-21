-- Knowledge backlog as an explicit flag (VYB-1331). Until now a topic was in the
-- backlog only because `study_day` was null. `in_backlog` says it outright;
-- the study day stays an independent, optional plan date.
--
-- Backward compatible: existing rows are backfilled in one statement, so every
-- topic without a day lands in the backlog and every topic with a day stays on
-- the plan. Callers that still send only `studyDay` get the old meaning (null
-- = backlog) through the defaults of the functions below.

alter table public.knowledge_topics
  add column in_backlog boolean not null default false;

update public.knowledge_topics set in_backlog = (study_day is null);

create index knowledge_topics_backlog_idx
  on public.knowledge_topics (user_id, catalog_id)
  where in_backlog;

create or replace function public.mcp_knowledge_topic_json(p_user uuid, p_id uuid)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', t.id,
    'catalogId', t.catalog_id,
    'title', t.title,
    'description', t.description,
    'position', t.position,
    'studyDay', t.study_day,
    'inBacklog', t.in_backlog,
    'tagIds', coalesce((
      select jsonb_agg(tt.tag_id order by tt.tag_id)
      from public.knowledge_topic_tags tt
      where tt.user_id = t.user_id and tt.topic_id = t.id), '[]'::jsonb),
    'reelCount', (
      select count(*)::int from public.knowledge_reels r
      where r.user_id = t.user_id and r.topic_id = t.id),
    'doneCount', (
      select count(*)::int from public.knowledge_reels r
      join public.knowledge_reel_progress p
        on p.user_id = r.user_id and p.reel_id = r.id
      where r.user_id = t.user_id and r.topic_id = t.id),
    'createdAt', t.created_at,
    'updatedAt', t.updated_at
  )
  from public.knowledge_topics t
  where t.user_id = p_user and t.id = p_id;
$$;

create or replace function public.mcp_list_knowledge_topics(
  p_token text,
  p_catalog_id uuid default null,
  p_tag_id uuid default null,
  p_q text default null,
  p_from date default null,
  p_to date default null,
  p_scope text default 'all',
  p_limit integer default 25,
  p_offset integer default 0)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_ids uuid[];
begin
  select coalesce(array_agg(x.id order by x.ord), '{}') into v_ids
  from (
    select t.id, row_number() over (order by t.study_day nulls last, t.position, t.created_at, t.id) as ord
    from public.knowledge_topics t
    where t.user_id = v_user
      and (p_catalog_id is null or t.catalog_id = p_catalog_id)
      and (p_tag_id is null or exists (
        select 1 from public.knowledge_topic_tags tt
        where tt.user_id = t.user_id and tt.topic_id = t.id and tt.tag_id = p_tag_id))
      and (p_q is null or t.title ilike '%' || p_q || '%' or t.description ilike '%' || p_q || '%')
      and (p_scope <> 'undated' or t.in_backlog)
      and (p_scope <> 'scheduled' or not t.in_backlog)
      and (p_scope = 'undated' or p_from is null or t.study_day between p_from and p_to)
  ) x;

  return jsonb_build_object(
    'items', coalesce((
      select jsonb_agg(public.mcp_knowledge_topic_json(v_user, id) order by ord)
      from unnest(v_ids[v_offset + 1 : v_offset + v_limit]) with ordinality u(id, ord)),
      '[]'::jsonb),
    'nextOffset', case when cardinality(v_ids) > v_offset + v_limit
                       then v_offset + v_limit end);
end;
$$;

drop function public.mcp_create_knowledge_topic(text, uuid, text, text, date, uuid[]);
drop function public.mcp_create_knowledge_lesson(text, uuid, text, text, date, text[], text[]);

create function public.mcp_create_knowledge_topic(
  p_token text, p_catalog_id uuid, p_title text,
  p_description text default null, p_study_day date default null,
  p_tag_ids uuid[] default '{}', p_in_backlog boolean default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_id uuid;
begin
  if not exists (
    select 1 from public.knowledge_catalogs
    where user_id = v_user and id = p_catalog_id) then
    return null;
  end if;
  insert into public.knowledge_topics
    (user_id, catalog_id, title, description, study_day, in_backlog, position)
  values (
    v_user, p_catalog_id, p_title, coalesce(p_description, ''), p_study_day,
    coalesce(p_in_backlog, p_study_day is null),
    coalesce((select max(position) + 1 from public.knowledge_topics
              where user_id = v_user and catalog_id = p_catalog_id), 0))
  returning id into v_id;
  perform public.mcp_sync_knowledge_topic_tags(v_user, v_id, coalesce(p_tag_ids, '{}'));
  return public.mcp_knowledge_topic_json(v_user, v_id);
exception when check_violation then
  raise exception 'Invalid topic title or description' using errcode = 'PT400';
end;
$$;

create or replace function public.mcp_update_knowledge_topic(
  p_token text, p_id uuid, p_patch jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_catalog uuid := (p_patch->>'catalogId')::uuid;
begin
  if p_patch ? 'catalogId' and not exists (
    select 1 from public.knowledge_catalogs
    where user_id = v_user and id = v_catalog) then
    raise exception 'Catalog not found' using errcode = 'PT400';
  end if;
  update public.knowledge_topics t set
    catalog_id = case when p_patch ? 'catalogId' then v_catalog else t.catalog_id end,
    title = case when p_patch ? 'title' then p_patch->>'title' else t.title end,
    description = case when p_patch ? 'description' then p_patch->>'description' else t.description end,
    study_day = case when p_patch ? 'studyDay' then (p_patch->>'studyDay')::date else t.study_day end,
    in_backlog = case
      when p_patch ? 'inBacklog' then (p_patch->>'inBacklog')::boolean
      when p_patch ? 'studyDay' then (p_patch->>'studyDay') is null
      else t.in_backlog end,
    position = case when p_patch ? 'position' then (p_patch->>'position')::int else t.position end
  where t.user_id = v_user and t.id = p_id;
  if not found then return null; end if;
  if p_patch ? 'tagIds' then
    perform public.mcp_sync_knowledge_topic_tags(v_user, p_id, array(
      select jsonb_array_elements_text(p_patch->'tagIds')::uuid));
  end if;
  return public.mcp_knowledge_topic_json(v_user, p_id);
exception when check_violation then
  raise exception 'Invalid topic title, description or position' using errcode = 'PT400';
end;
$$;

create function public.mcp_create_knowledge_lesson(
  p_token text, p_catalog_id uuid, p_title text,
  p_description text default null, p_study_day date default null,
  p_tag_names text[] default '{}', p_reels text[] default '{}',
  p_in_backlog boolean default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_topic uuid;
  v_tag uuid;
  v_name text;
  v_body text;
  v_pos integer := 0;
begin
  if not exists (
    select 1 from public.knowledge_catalogs
    where user_id = v_user and id = p_catalog_id) then
    return null;
  end if;
  insert into public.knowledge_topics
    (user_id, catalog_id, title, description, study_day, in_backlog, position)
  values (
    v_user, p_catalog_id, p_title, coalesce(p_description, ''), p_study_day,
    coalesce(p_in_backlog, p_study_day is null),
    coalesce((select max(position) + 1 from public.knowledge_topics
              where user_id = v_user and catalog_id = p_catalog_id), 0))
  returning id into v_topic;

  foreach v_name in array coalesce(p_tag_names, '{}') loop
    select id into v_tag from public.knowledge_tags
    where user_id = v_user and lower(btrim(name)) = lower(btrim(v_name));
    if v_tag is null then
      insert into public.knowledge_tags (user_id, name) values (v_user, v_name)
      returning id into v_tag;
    end if;
    insert into public.knowledge_topic_tags (user_id, topic_id, tag_id)
    values (v_user, v_topic, v_tag) on conflict do nothing;
    v_tag := null;
  end loop;

  foreach v_body in array coalesce(p_reels, '{}') loop
    insert into public.knowledge_reels (user_id, topic_id, body, position)
    values (v_user, v_topic, v_body, v_pos);
    v_pos := v_pos + 1;
  end loop;

  return jsonb_build_object(
    'topic', public.mcp_knowledge_topic_json(v_user, v_topic),
    'reels', coalesce((
      select jsonb_agg(public.mcp_knowledge_reel_json(v_user, r.id)
        order by r.position, r.created_at)
      from public.knowledge_reels r
      where r.user_id = v_user and r.topic_id = v_topic), '[]'::jsonb));
exception when check_violation then
  raise exception 'Invalid lesson: title, description, tag name or reel body out of range' using errcode = 'PT400';
end;
$$;

-- Re-applied: the recreated functions get the same grants as the rest.
-- Only functions taking the token are callable with the anonymous key; the
-- helpers taking a user id stay private.
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig, p.proargnames[1] = 'p_token' as public_api
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname like 'mcp\_%knowledge%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.public_api then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    end if;
  end loop;
end;
$$;
