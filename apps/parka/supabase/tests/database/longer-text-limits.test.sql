-- Long free-text limits: the new maximum is accepted, one character more is
-- refused, by the constraints and by the MCP functions. Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, instance_id, aud, role, email)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@parka.test');

insert into public.mcp_tokens (id, user_id, name, token_hash, token_hint, token_tail)
values ('0b9a4a52-1111-4111-8111-111111111111', '00000000-0000-0000-0000-0000000000a1', 'A',
  encode(sha256(convert_to('secret-token-aaaaaaaaaaaa', 'utf8')), 'hex'), 'abcd', 'wxyz');

insert into public.time_categories (user_id, id, name)
values ('00000000-0000-0000-0000-0000000000a1', 'work', 'Praca') on conflict do nothing;
insert into public.time_priorities (user_id, id, name, value)
values ('00000000-0000-0000-0000-0000000000a1', 'high', 'Wysoki', 9) on conflict do nothing;

-- Task, rule and template descriptions: 7500.
select lives_ok(
  $$insert into public.time_tasks (user_id, id, title, description, category_id, priority_id, day)
    values ('00000000-0000-0000-0000-0000000000a1', 't-a', 'A', repeat('x', 7500), 'work', 'high', '2026-12-29')$$,
  'a task description of 7500 characters is accepted');
select throws_ok(
  $$update public.time_tasks set description = repeat('x', 7501) where id = 't-a'$$,
  '23514', null, 'a task description of 7501 characters is refused');
select lives_ok(
  $$insert into public.time_recurring (user_id, id, title, description, category_id, priority_id, interval, start_date)
    values ('00000000-0000-0000-0000-0000000000a1', 'r-a', 'R', repeat('x', 7500), 'work', 'high', 'daily', '2026-12-29')$$,
  'a rule description of 7500 characters is accepted');
select throws_ok(
  $$update public.time_recurring set description = repeat('x', 7501) where id = 'r-a'$$,
  '23514', null, 'a rule description of 7501 characters is refused');
select lives_ok(
  $$insert into public.time_templates (user_id, id, title, description, category_id, priority_id)
    values ('00000000-0000-0000-0000-0000000000a1', 'tpl-a', 'T', repeat('x', 7500), 'work', 'high')$$,
  'a template description of 7500 characters is accepted');
select throws_ok(
  $$update public.time_templates set description = repeat('x', 7501) where id = 'tpl-a'$$,
  '23514', null, 'a template description of 7501 characters is refused');

-- History keeps up to 750 characters of a value.
select is(
  (select char_length(new_value) from public.time_task_history where task_id = 't-a' and kind = 'created'),
  1, 'the creation entry keeps the title');
select lives_ok(
  $$update public.time_tasks set description = repeat('y', 900) where id = 't-a'$$,
  'a long description is edited');
select is(
  (select char_length(new_value) from public.time_task_history where task_id = 't-a' and field = 'description' limit 1),
  750, 'history keeps 750 characters of it');

-- Comments: 3000, table and MCP.
select lives_ok(
  $$insert into public.time_task_comments (user_id, task_id, body) values ('00000000-0000-0000-0000-0000000000a1', 't-a', repeat('x', 3000))$$,
  'a comment of 3000 characters is accepted');
select throws_ok(
  $$insert into public.time_task_comments (user_id, task_id, body) values ('00000000-0000-0000-0000-0000000000a1', 't-a', repeat('x', 3001))$$,
  '23514', null, 'a comment of 3001 characters is refused');
select is(
  char_length(public.mcp_add_task_comment('secret-token-aaaaaaaaaaaa', 't-a', repeat('x', 3000)) ->> 'body'),
  3000, 'a bot comment of 3000 characters is accepted');
select throws_ok(
  $$select public.mcp_add_task_comment('secret-token-aaaaaaaaaaaa', 't-a', repeat('x', 3001))$$,
  'PT400', 'comment must be 1 to 3000 characters', 'a bot comment of 3001 characters is refused');

-- Knowledge descriptions: 750.
select lives_ok(
  $$insert into public.knowledge_catalogs (user_id, id, name, description)
    values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c001', 'K', repeat('x', 750))$$,
  'a catalog description of 750 characters is accepted');
select throws_ok(
  $$update public.knowledge_catalogs set description = repeat('x', 751) where id = '00000000-0000-0000-0000-00000000c001'$$,
  '23514', null, 'a catalog description of 751 characters is refused');
select lives_ok(
  $$insert into public.knowledge_topics (user_id, id, catalog_id, title, description)
    values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000c001', 'L', repeat('x', 750))$$,
  'a lesson description of 750 characters is accepted');
select throws_ok(
  $$update public.knowledge_topics set description = repeat('x', 751) where id = '00000000-0000-0000-0000-00000000d001'$$,
  '23514', null, 'a lesson description of 751 characters is refused');

-- Reel bodies: 12000, table and MCP.
select lives_ok(
  $$insert into public.knowledge_reels (user_id, id, topic_id, body)
    values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000d001', repeat('x', 12000))$$,
  'a reel of 12000 characters is accepted');
select throws_ok(
  $$update public.knowledge_reels set body = repeat('x', 12001) where id = '00000000-0000-0000-0000-00000000e001'$$,
  '23514', null, 'a reel of 12001 characters is refused');
select is(
  char_length(public.mcp_create_knowledge_reel('secret-token-aaaaaaaaaaaa', '00000000-0000-0000-0000-00000000d001', repeat('x', 12000)) ->> 'body'),
  12000, 'a bot reel of 12000 characters is accepted');
select throws_ok(
  $$select public.mcp_create_knowledge_reel('secret-token-aaaaaaaaaaaa', '00000000-0000-0000-0000-00000000d001', repeat('x', 12001))$$,
  'PT400', 'A reel needs a body of 1 to 12000 characters', 'a bot reel of 12001 characters is refused');
select is(
  char_length(public.mcp_update_knowledge_reel('secret-token-aaaaaaaaaaaa', '00000000-0000-0000-0000-00000000e001',
    jsonb_build_object('body', repeat('y', 12000))) ->> 'body'),
  12000, 'a bot edit of 12000 characters is accepted');
select throws_ok(
  $$select public.mcp_update_knowledge_reel('secret-token-aaaaaaaaaaaa', '00000000-0000-0000-0000-00000000e001',
    jsonb_build_object('body', repeat('y', 12001)))$$,
  'PT400', 'A reel needs a body of 1 to 12000 characters', 'a bot edit of 12001 characters is refused');

-- Replacing the functions must not reopen the private one.
select ok(
  not has_function_privilege('anon', 'public.record_task_history(uuid, text, text, text, text, text)', 'execute'),
  'the history writer stays private');

select * from finish();
rollback;
