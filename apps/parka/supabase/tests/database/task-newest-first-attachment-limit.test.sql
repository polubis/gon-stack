-- A task takes 15 attachments on every write path; MCP lists comments and
-- history newest first. Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, instance_id, aud, role, email)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'limit-a@parka.test');
insert into public.time_categories (user_id, id, name)
values ('00000000-0000-0000-0000-0000000000a1', 'work', 'Praca')
on conflict do nothing;
insert into public.time_priorities (user_id, id, name, value)
values ('00000000-0000-0000-0000-0000000000a1', 'high', 'Wysoki', 1)
on conflict do nothing;
insert into public.time_tasks (user_id, id, title, category_id, priority_id, day)
values ('00000000-0000-0000-0000-0000000000a1', 't-a', 'Zadanie A', 'work', 'high', '2026-10-31');
insert into public.mcp_tokens (id, user_id, name, token_hash, token_hint, token_tail)
values (
  '0b9a4a52-1111-4111-8111-111111111111',
  '00000000-0000-0000-0000-0000000000a1',
  'Claude Desktop',
  encode(sha256(convert_to('secret-token-aaaaaaaaaaaa', 'utf8')), 'hex'),
  'abcd', 'wxyz'
);

insert into public.time_task_comments (user_id, task_id, body, created_at)
values
  ('00000000-0000-0000-0000-0000000000a1', 't-a', 'oldest', '2026-10-31 10:00+00'),
  ('00000000-0000-0000-0000-0000000000a1', 't-a', 'newest', '2026-10-31 12:00+00'),
  ('00000000-0000-0000-0000-0000000000a1', 't-a', 'middle', '2026-10-31 11:00+00');

select is(
  (select jsonb_agg(i ->> 'body' order by n)
   from jsonb_array_elements(
     public.mcp_list_task_comments('secret-token-aaaaaaaaaaaa', 't-a') -> 'items'
   ) with ordinality as e(i, n)),
  '["newest", "middle", "oldest"]'::jsonb,
  'comments are listed newest first');
select is(
  public.mcp_list_task_history('secret-token-aaaaaaaaaaaa', 't-a') #>> '{items,0,to}',
  'middle', 'history starts with the latest change');
select is(
  public.mcp_list_task_history('secret-token-aaaaaaaaaaaa', 't-a') #>> '{items,3,kind}',
  'created', 'history ends with the creation');

-- 14 stored: one more fits through every path, the 16th does not.
insert into public.time_task_attachments (user_id, id, task_id, name, size, mime)
select '00000000-0000-0000-0000-0000000000a1', gen_random_uuid(), 't-a', 'f' || g, 1, 'text/plain'
from generate_series(1, 14) g;

create temporary table t as
select public.mcp_request_upload('secret-token-aaaaaaaaaaaa', 't-a', 'a.txt', 'text/plain') as first,
       public.mcp_request_upload('secret-token-aaaaaaaaaaaa', 't-a', 'b.txt', 'text/plain') as second;
select public.mcp_claim_upload(first ->> 'ticket'), public.mcp_claim_upload(second ->> 'ticket') from t;

select lives_ok(
  $$select public.mcp_finish_upload((select first ->> 'ticket' from t), '0bc01207-5250-4718-a917-8041238c93d2', 'a.txt', 1, 'text/plain')$$,
  'the 15th file is recorded through MCP');
select throws_ok(
  $$select public.mcp_finish_upload((select second ->> 'ticket' from t), '1bc01207-5250-4718-a917-8041238c93d2', 'b.txt', 1, 'text/plain')$$,
  'PT400', 'a task takes at most 15 attachments', 'a ticket issued earlier cannot add the 16th');
select throws_ok(
  $$select public.mcp_request_upload('secret-token-aaaaaaaaaaaa', 't-a', 'c.txt', 'text/plain')$$,
  'PT400', 'a task takes at most 15 attachments', 'no ticket for a full task');
select throws_ok(
  $$insert into public.time_task_attachments (user_id, id, task_id, name, size, mime)
    values ('00000000-0000-0000-0000-0000000000a1', gen_random_uuid(), 't-a', 'd', 1, 'text/plain')$$,
  '23514', 'Task attachment limit reached', 'the table refuses the 16th file');
select is(
  (select count(*)::int from public.time_task_attachments where task_id = 't-a'),
  15, 'the task holds 15 files');

select * from finish();
rollback;
