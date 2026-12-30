-- Parallel knowledge creation through MCP (VYB-1443): topics take distinct
-- positions, and lessons sharing a new tag all succeed.
--
-- Backward compatible: same signatures, so grants stay and the deployed worker
-- needs no change.

create or replace function public.mcp_create_knowledge_topic(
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
  -- Same lock as lesson creation: topics and lessons of one catalog queue
  -- here, so each sees the positions the previous one took.
  perform 1 from public.knowledge_catalogs
  where user_id = v_user and id = p_catalog_id
  for no key update;
  if not found then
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

create or replace function public.mcp_create_knowledge_lesson(
  p_token text, p_catalog_id uuid, p_title text,
  p_description text default null, p_study_day date default null,
  p_tag_names text[] default '{}', p_reels text[] default '{}',
  p_in_backlog boolean default null, p_position integer default null)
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
  v_position integer := p_position;
  v_free integer;
begin
  if p_position < 0 or p_position > 100000 then
    raise exception 'Invalid lesson position' using errcode = 'PT400';
  end if;
  -- Lesson creations of one catalog queue here, so each sees the positions the
  -- previous one took. `no key` leaves foreign key checks unblocked.
  perform 1 from public.knowledge_catalogs
  where user_id = v_user and id = p_catalog_id
  for no key update;
  if not found then
    return null;
  end if;
  if p_position is null then
    select coalesce(max(position) + 1, 0) into v_position
    from public.knowledge_topics
    where user_id = v_user and catalog_id = p_catalog_id;
  else
    -- Make room only when the position is taken: move the unbroken run that
    -- starts there, up to the first free number. Free positions stay as asked,
    -- whatever order parallel calls arrive in.
    select min(s.position) into v_free
    from (
      select p_position as position
      union all
      select t.position + 1 from public.knowledge_topics t
      where t.user_id = v_user and t.catalog_id = p_catalog_id
        and t.position >= p_position
    ) s
    where not exists (
      select 1 from public.knowledge_topics t
      where t.user_id = v_user and t.catalog_id = p_catalog_id
        and t.position = s.position);
    update public.knowledge_topics t set position = t.position + 1
    where t.user_id = v_user and t.catalog_id = p_catalog_id
      and t.position >= p_position and t.position < v_free;
  end if;
  insert into public.knowledge_topics
    (user_id, catalog_id, title, description, study_day, in_backlog, position)
  values (
    v_user, p_catalog_id, p_title, coalesce(p_description, ''), p_study_day,
    coalesce(p_in_backlog, p_study_day is null), v_position)
  returning id into v_topic;

  -- Catalog locks do not cover tags. Every call takes new names in one order,
  -- so two calls sharing names wait for each other instead of deadlocking.
  for v_name in
    select n from unnest(p_tag_names) n order by lower(btrim(n))
  loop
    loop
      select id into v_tag from public.knowledge_tags
      where user_id = v_user and lower(btrim(name)) = lower(btrim(v_name));
      exit when found;
      -- Waits for a parallel insert of this name; the next turn reads it.
      insert into public.knowledge_tags (user_id, name) values (v_user, v_name)
      on conflict (user_id, lower(btrim(name))) do nothing
      returning id into v_tag;
      exit when found;
    end loop;
    insert into public.knowledge_topic_tags (user_id, topic_id, tag_id)
    values (v_user, v_topic, v_tag) on conflict do nothing;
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
