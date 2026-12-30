-- The web demo course is stored by one call (VYB-1470). The worker read and then
-- inserted category, tags and catalog in separate requests, so two parallel
-- starts hit the unique indexes or stored the course twice.
--
-- Backward compatible: a new function only, the deployed worker keeps writing
-- the tables as before. Security invoker: row level security applies.

create function public.knowledge_demo_create(p_course jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_category uuid;
  v_catalog uuid;
  v_topic uuid;
  v_topics uuid[] := '{}';
  v_tag uuid;
  v_name text;
  v_lesson jsonb;
  v_index bigint;
begin
  -- Starts of one owner queue here until commit, so the later one sees the
  -- course the earlier one stored.
  perform pg_advisory_xact_lock(
    hashtextextended('knowledge_demo:' || v_user, 0));

  -- The catalog name marks the course.
  select id, category_id into v_catalog, v_category
  from public.knowledge_catalogs
  where user_id = v_user and name = p_course->'catalog'->>'name'
  order by created_at
  limit 1;
  if v_category is not null then
    return jsonb_build_object(
      'created', false, 'categoryId', v_category, 'catalogId', v_catalog,
      'topicIds', coalesce((
        select jsonb_agg(t.id order by t.position, t.created_at)
        from public.knowledge_topics t
        where t.user_id = v_user and t.catalog_id = v_catalog), '[]'::jsonb));
  end if;

  -- Other writers do not take the lock above: reuse a name whoever stored it.
  loop
    select id into v_category from public.knowledge_categories
    where user_id = v_user
      and lower(btrim(name)) = lower(btrim(p_course->'category'->>'name'));
    exit when found;
    insert into public.knowledge_categories (user_id, name, color)
    values (v_user, p_course->'category'->>'name', p_course->'category'->>'color')
    on conflict (user_id, lower(btrim(name))) do nothing
    returning id into v_category;
    exit when found;
  end loop;

  -- Same order as MCP lesson creation, so the two never deadlock on tags.
  for v_name in
    select n from jsonb_array_elements_text(p_course->'tags') n
    order by lower(btrim(n))
  loop
    loop
      perform 1 from public.knowledge_tags
      where user_id = v_user and lower(btrim(name)) = lower(btrim(v_name));
      exit when found;
      insert into public.knowledge_tags (user_id, name) values (v_user, v_name)
      on conflict (user_id, lower(btrim(name))) do nothing;
    end loop;
  end loop;

  insert into public.knowledge_catalogs (user_id, category_id, name, description)
  values (
    v_user, v_category, p_course->'catalog'->>'name',
    p_course->'catalog'->>'description')
  returning id into v_catalog;

  for v_lesson, v_index in
    select l, i - 1
    from jsonb_array_elements(p_course->'lessons') with ordinality as e(l, i)
    order by i
  loop
    insert into public.knowledge_topics
      (user_id, catalog_id, title, description, position, study_day)
    values (
      v_user, v_catalog, v_lesson->>'title', v_lesson->>'description',
      v_index, (v_lesson->>'studyDay')::date)
    returning id into v_topic;
    v_topics := v_topics || v_topic;

    for v_name in select jsonb_array_elements_text(v_lesson->'tags') loop
      select id into v_tag from public.knowledge_tags
      where user_id = v_user and lower(btrim(name)) = lower(btrim(v_name));
      insert into public.knowledge_topic_tags (user_id, topic_id, tag_id)
      values (v_user, v_topic, v_tag);
    end loop;

    insert into public.knowledge_reels (user_id, topic_id, body, position)
    select v_user, v_topic, body, i - 1
    from jsonb_array_elements_text(v_lesson->'reels')
      with ordinality as r(body, i);
  end loop;

  return jsonb_build_object(
    'created', true, 'categoryId', v_category, 'catalogId', v_catalog,
    'topicIds', to_jsonb(v_topics));
end;
$$;

revoke all on function public.knowledge_demo_create(jsonb) from public, anon;
grant execute on function public.knowledge_demo_create(jsonb) to authenticated;
