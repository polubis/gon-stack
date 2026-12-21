-- Asserts after the migration ran over the legacy rows. Raises on a mismatch.
do $$
declare
  v_bad int;
begin
  -- Topics with a study day stay on the plan.
  select count(*) into v_bad from public.knowledge_topics
  where study_day is not null and in_backlog;
  assert v_bad = 0, format('%s dated topics wrongly moved to the backlog', v_bad);

  -- Topics without a study day land in the backlog.
  select count(*) into v_bad from public.knowledge_topics
  where study_day is null and not in_backlog;
  assert v_bad = 0, format('%s undated topics missed the backlog', v_bad);

  -- Nothing lost, days untouched.
  assert (select count(*) from public.knowledge_topics) = 6, 'row count changed';
  assert (select study_day from public.knowledge_topics
          where id = '00000000-0000-0000-0000-00000000d001') = date '2026-12-21',
    'a study day changed';

  -- Per user: A has 2 dated + 2 undated, B has 1 dated + 1 undated.
  assert (select count(*) from public.knowledge_topics
          where in_backlog and user_id = '00000000-0000-0000-0000-0000000000a1') = 2,
    'user A backlog size';
  assert (select count(*) from public.knowledge_topics
          where in_backlog and user_id = '00000000-0000-0000-0000-0000000000b2') = 1,
    'user B backlog size';
end;
$$;
