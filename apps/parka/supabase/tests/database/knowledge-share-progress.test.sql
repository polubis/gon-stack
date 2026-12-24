-- Finished reels of a share link at the database: the account and device
-- session paths, share access rules (selection, password, expiry), the owner's
-- own progress, the rate limit, and RLS on the table. Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner@parka.test'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'reader@parka.test');

insert into public.knowledge_catalogs (user_id, id, name, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c001', 'Kurs', 0);
insert into public.knowledge_topics (user_id, id, catalog_id, title, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000c001', 'Lekcja', 0);
insert into public.knowledge_reels (user_id, id, topic_id, body, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000d001', 'jeden', 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-00000000d001', 'dwa', 1);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select public.knowledge_share_save(null, 'open-course', 'Otwarty', null, 'clear', null, null, false,
  array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}');
select public.knowledge_share_save(null, 'secret-course', 'Hasło', 'correct horse', 'set', null, null, false,
  array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}');
select public.knowledge_share_save(null, 'old-course', 'Stary', null, 'clear', now() + interval '1 hour', null, false,
  array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}');
select public.knowledge_share_save(null, 'one-reel', 'Jedna rolka', null, 'clear', null, null, false,
  '{}', '{}', array['00000000-0000-0000-0000-00000000e002']::uuid[]);
reset role;
update public.knowledge_shares set expires_at = now() - interval '1 minute' where slug = 'old-course';

-- Anonymous visitor.
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, repeat('a', 48), 'open-course', null) ->> 'savedTo',
  'device', 'anonymous mark is saved to the device session');
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, repeat('a', 48), 'open-course', null) ->> 'outcome',
  'ok', 'marking twice is safe');
select is(
  public.knowledge_share_progress_read(array['00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002']::uuid[], repeat('a', 48)) -> 'done',
  '["00000000-0000-0000-0000-00000000e001"]'::jsonb, 'the device reads its marks back');
select is(
  public.knowledge_share_progress_read(array['00000000-0000-0000-0000-00000000e001']::uuid[], repeat('b', 48)) -> 'done',
  '[]'::jsonb, 'another device sees none of them');
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, repeat('a', 48), 'one-reel', null) ->> 'outcome',
  'not_found', 'a reel outside the link cannot be marked');
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, repeat('a', 48), 'secret-course', null) ->> 'outcome',
  'password_required', 'a protected link needs the password');
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, repeat('a', 48), 'old-course', null) ->> 'outcome',
  'expired', 'an expired link saves nothing');
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, repeat('a', 48), null, null) ->> 'outcome',
  'invalid', 'a link is required');
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, 'not-hex', 'open-course', null) ->> 'outcome',
  'invalid', 'a malformed session id is refused');
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', false, repeat('a', 48), 'open-course', null) ->> 'outcome',
  'ok', 'unmarking works');
select is(
  public.knowledge_share_progress_read(array['00000000-0000-0000-0000-00000000e001']::uuid[], repeat('a', 48)) -> 'done',
  '[]'::jsonb, 'the unmarked reel is open again');
select throws_ok(
  'select * from public.knowledge_share_progress', '42501', null,
  'anonymous cannot read the table');

-- Signed-in reader who is not the owner.
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
set local role authenticated;
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e002', true, repeat('c', 48), 'open-course', null) ->> 'savedTo',
  'account', 'a signed-in reader saves to the account');
select is(
  public.knowledge_share_progress_read(array['00000000-0000-0000-0000-00000000e002']::uuid[], repeat('d', 48)) -> 'done',
  '["00000000-0000-0000-0000-00000000e002"]'::jsonb, 'the account sees it from another device');
select is(
  (select count(*)::integer from public.knowledge_share_progress), 1,
  'a reader sees only own rows');
select throws_ok(
  $$delete from public.knowledge_share_progress$$, '42501', null,
  'the table is not writable directly');

-- The owner reading their own link: the app progress itself.
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, repeat('e', 48), 'open-course', null);
select is(
  (select count(*)::integer from public.knowledge_reel_progress
   where reel_id = '00000000-0000-0000-0000-00000000e001'),
  1, 'the owner mark is the regular app progress');
select is(
  public.knowledge_share_progress_read(array['00000000-0000-0000-0000-00000000e001']::uuid[], repeat('e', 48)) -> 'done',
  '["00000000-0000-0000-0000-00000000e001"]'::jsonb, 'and the link shows it');
select is(
  (select count(*)::integer from public.knowledge_share_progress), 1,
  'the owner sees the marks of readers');

-- Rate limit: 600 new marks of one device per hour.
reset role;
insert into public.knowledge_reels (user_id, id, topic_id, body, position)
select '00000000-0000-0000-0000-0000000000a1', gen_random_uuid(), '00000000-0000-0000-0000-00000000d001', 'x', 10 + n
from generate_series(1, 600) as n;
insert into public.knowledge_share_progress (reel_owner, reel_id, session_id)
select user_id, id, repeat('f', 48) from public.knowledge_reels where position >= 10;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  public.knowledge_share_progress_set('00000000-0000-0000-0000-00000000e001', true, repeat('f', 48), 'open-course', null) ->> 'outcome',
  'rate_limited', 'too many new marks of one device are refused');
reset role;
delete from public.knowledge_reels where position >= 10;
select is(
  (select count(*)::integer from public.knowledge_share_progress where session_id = repeat('f', 48)),
  0, 'marks go with their reel');

select * from finish();
rollback;
