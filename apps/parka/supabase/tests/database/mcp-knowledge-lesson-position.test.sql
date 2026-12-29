-- mcp_create_knowledge_lesson position: appends by default, takes the asked
-- place, moves only what is in the way, keeps owners and atomicity.
-- Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
create extension if not exists pgrowlocks with schema extensions;
select plan(14);

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@parka.test');

insert into public.mcp_tokens (id, user_id, name, token_hash, token_hint, token_tail)
values
  ('0b9a4a52-1111-4111-8111-111111111111', '00000000-0000-0000-0000-0000000000a1', 'A',
   encode(sha256(convert_to('secret-token-aaaaaaaaaaaa', 'utf8')), 'hex'), 'abcd', 'wxyz');

insert into public.knowledge_catalogs (user_id, id, name)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c0a1', 'Kurs'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c0a2', 'Rownolegly'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c0a3', 'Inny');

create function pg_temp.lesson(p_title text, p_position integer default null, p_catalog text default 'c0a1')
returns jsonb language sql as $$
  select public.mcp_create_knowledge_lesson(
    'secret-token-aaaaaaaaaaaa', ('00000000-0000-0000-0000-00000000' || p_catalog)::uuid,
    p_title, null, null, '{}', array['rolka'], null, p_position);
$$;

create function pg_temp.layout(p_catalog text default 'c0a1')
returns text language sql as $$
  select string_agg(title || ':' || position, ' ' order by position, created_at)
  from public.knowledge_topics
  where catalog_id = ('00000000-0000-0000-0000-00000000' || p_catalog)::uuid;
$$;

select pg_temp.lesson('A');
select pg_temp.lesson('B');
select pg_temp.lesson('C');
select is(pg_temp.layout(), 'A:0 B:1 C:2', 'lessons without a position go to the end');

select is((pg_temp.lesson('S', 0)->'topic'->>'position')::int, 0, 'the new lesson reports its position');
select is(pg_temp.layout(), 'S:0 A:1 B:2 C:3', 'a lesson at the start moves the rest down');

select pg_temp.lesson('M', 2);
select is(pg_temp.layout(), 'S:0 A:1 M:2 B:3 C:4', 'a lesson in the middle moves only what follows');

select pg_temp.lesson('F', 10);
select pg_temp.lesson('E');
select is(pg_temp.layout(), 'S:0 A:1 M:2 B:3 C:4 F:10 E:11', 'a position beyond the end is kept and appends follow it');

select pg_temp.lesson('G', 4);
select is(pg_temp.layout(), 'S:0 A:1 M:2 B:3 G:4 C:5 F:10 E:11', 'lessons after a gap stay where they are');

-- Parallel calls arrive in any order: each asked position is kept.
select pg_temp.lesson('L2', 2, 'c0a2');
select pg_temp.lesson('L0', 0, 'c0a2');
select pg_temp.lesson('L3', 3, 'c0a2');
select pg_temp.lesson('L1', 1, 'c0a2');
select is(pg_temp.layout('c0a2'), 'L0:0 L1:1 L2:2 L3:3', 'the arrival order does not change the asked order');

select pg_temp.lesson('Z', 0, 'c0a3');
select is(pg_temp.layout(), 'S:0 A:1 M:2 B:3 G:4 C:5 F:10 E:11', 'other catalogs are not moved');

-- One transaction cannot race itself: check the lock that queues the calls.
select ok(
  exists (
    select 1 from extensions.pgrowlocks('public.knowledge_catalogs') l
    join public.knowledge_catalogs c on c.ctid = l.locked_row
    where c.id = '00000000-0000-0000-0000-00000000c0a1'
      and 'For No Key Update' = any (l.modes)),
  'creating a lesson locks its catalog until commit');

select throws_ok($$select pg_temp.lesson('X', -1)$$, 'PT400', null, 'a negative position is refused');
select throws_ok($$select pg_temp.lesson('X', 100001)$$, 'PT400', null, 'a position above the limit is refused');
select throws_ok(
  $$select public.mcp_create_knowledge_lesson(
    'secret-token-aaaaaaaaaaaa', '00000000-0000-0000-0000-00000000c0a1', 'X', null, null, '{}', array[''], null, 0)$$,
  'PT400', null, 'a blank reel refuses the lesson');
select is(pg_temp.layout(), 'S:0 A:1 M:2 B:3 G:4 C:5 F:10 E:11', 'a refused lesson moves nothing');
select is(
  public.mcp_create_knowledge_lesson(
    'secret-token-aaaaaaaaaaaa', null, 'X', null, null, '{}', array['rolka'], null, 0),
  null, 'a lesson needs a catalog');

select * from finish();
rollback;
