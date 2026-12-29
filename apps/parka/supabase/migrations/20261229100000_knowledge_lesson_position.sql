-- A lesson created through MCP can take a position in its catalog (VYB-1435).
-- Left out, it goes to the end. Creations in one catalog are serialized, so
-- parallel calls never take the same number.
--
-- Backward compatible: `p_position` has a default, so the deployed worker keeps
-- calling the function with the arguments it knows.

drop function public.mcp_create_knowledge_lesson(
  text, uuid, text, text, date, text[], text[], boolean);

create function public.mcp_create_knowledge_lesson(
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

revoke all on function public.mcp_create_knowledge_lesson(
  text, uuid, text, text, date, text[], text[], boolean, integer)
  from public, anon, authenticated;
grant execute on function public.mcp_create_knowledge_lesson(
  text, uuid, text, text, date, text[], text[], boolean, integer)
  to anon, authenticated;
