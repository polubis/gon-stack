-- Ratings of reels of a share link at the database: one per account and per
-- device, change instead of add, share access rules, rate limit and RLS.
-- Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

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
select public.knowledge_share_save(null, 'one-reel', 'Jedna rolka', null, 'clear', null, null, false,
  '{}', '{}', array['00000000-0000-0000-0000-00000000e002']::uuid[]);
reset role;

-- Anonymous visitor.
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'good', repeat('a', 48), 'open-course', null) ->> 'outcome',
  'ok', 'an anonymous visitor can rate');
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'bad', repeat('a', 48), 'open-course', null) ->> 'outcome',
  'ok', 'rating again changes it');
select is(
  public.knowledge_share_rating_read(array['00000000-0000-0000-0000-00000000e001']::uuid[], repeat('a', 48)) -> 'ratings',
  '{"00000000-0000-0000-0000-00000000e001": "bad"}'::jsonb, 'the device reads its rating back');
select is(
  public.knowledge_share_rating_read(array['00000000-0000-0000-0000-00000000e001']::uuid[], repeat('b', 48)) -> 'ratings',
  '{}'::jsonb, 'another device sees none');
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'meh', repeat('a', 48), 'open-course', null) ->> 'outcome',
  'invalid', 'only the five reactions are accepted');
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'good', repeat('a', 48), 'one-reel', null) ->> 'outcome',
  'not_found', 'a reel outside the link cannot be rated');
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'good', repeat('a', 48), 'secret-course', null) ->> 'outcome',
  'password_required', 'a protected link needs the password');
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'good', repeat('a', 48), null, null) ->> 'outcome',
  'invalid', 'a link is required');
select throws_ok(
  $$select * from public.knowledge_share_ratings$$, '42501', null,
  'anonymous cannot read the table');
reset role;
select is(
  (select count(*)::int from public.knowledge_share_ratings
   where reel_owner = '00000000-0000-0000-0000-0000000000a1'), 1,
  'one row per device and reel');

-- Signing in on the same device takes the anonymous rating over.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
set local role authenticated;
select is(
  public.knowledge_share_rating_read(array['00000000-0000-0000-0000-00000000e001']::uuid[], repeat('a', 48)) -> 'ratings',
  '{"00000000-0000-0000-0000-00000000e001": "bad"}'::jsonb, 'the reader sees the device rating after signing in');
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'perfect', repeat('a', 48), 'open-course', null) ->> 'outcome',
  'ok', 'and changes it');
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'ugly', repeat('c', 48), 'open-course', null) ->> 'outcome',
  'ok', 'another device of the same account changes the same rating');
reset role;
select is(
  (select array_agg(category || ':' || coalesce(user_id::text, 'anon')) from public.knowledge_share_ratings
   where reel_owner = '00000000-0000-0000-0000-0000000000a1'),
  array['ugly:00000000-0000-0000-0000-0000000000b2'], 'still one row, now of the account');

-- Signing out does not give a second vote.
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'good', repeat('a', 48), 'open-course', null) ->> 'outcome',
  'rated_on_account', 'the signed-out device cannot add another');
reset role;

-- RLS: the reader and the owner read, a stranger does not.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.knowledge_share_ratings), 1, 'the owner sees ratings of own reels');
select throws_ok(
  $$update public.knowledge_share_ratings set category = 'good'$$, '42501', null,
  'nobody writes the table directly');
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.knowledge_share_ratings), 0, 'a stranger sees nothing');
reset role;

-- Rate limit of new ratings of one device.
insert into public.knowledge_share_ratings (reel_owner, reel_id, session_id, category)
select '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e001', repeat('d', 48), 'good';
-- 599 more of the same device, under accounts made for it.
with readers as (
  insert into auth.users (id, instance_id, aud, role, email)
  select gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'r' || n || '@parka.test'
  from generate_series(1, 599) n
  returning id
)
insert into public.knowledge_share_ratings (reel_owner, reel_id, user_id, session_id, category)
select '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e001', id, repeat('d', 48), 'good'
from readers;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e002', 'good', repeat('d', 48), 'open-course', null) ->> 'outcome',
  'rate_limited', 'too many new ratings from one device');
select is(
  public.knowledge_share_rating_set('00000000-0000-0000-0000-00000000e001', 'decent', repeat('d', 48), 'open-course', null) ->> 'outcome',
  'ok', 'changing an existing one is not limited');
reset role;

select * from finish();
rollback;
