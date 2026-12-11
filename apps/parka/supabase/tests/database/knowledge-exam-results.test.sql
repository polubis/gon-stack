-- Exam results at the database: the attempts limit read from the reel body,
-- the account (signed in) and device session (anonymous) paths, share access
-- rules (selection, password, expiry), the rate limit, and RLS on the table.
-- Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner@parka.test'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'taker@parka.test');

insert into public.knowledge_catalogs (user_id, id, name, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c001', 'Kurs', 0);
insert into public.knowledge_topics (user_id, id, catalog_id, title, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000c001', 'Lekcja', 0);
insert into public.knowledge_reels (user_id, id, topic_id, body, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000d001',
   E'Intro\n\n```exam\nattempts: 2\nduration: 10\nquestion-time: 30\n---\ntype: text\nquestion: 2+2?\nanswer: 4\n```\n\n~~~exam\nattempts: 3\nduration: 5\nquestion-time: 20\n---\ntype: text\nquestion: 1+1?\nanswer: 2\n~~~', 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-00000000d001',
   E'```quiz\ntype: text\nquestion: a?\nanswer: b\n```', 1),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e003', '00000000-0000-0000-0000-00000000d001',
   E'```exam\nattempts: 99\nduration: 10\nquestion-time: 30\n---\ntype: text\nquestion: x?\nanswer: y\n```', 2);

-- Links: open catalog, password-protected, expired, and one that holds only the quiz reel.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select public.knowledge_share_save(null, 'open-course', 'Otwarty', null, 'clear', null, null, false,
  array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}');
select public.knowledge_share_save(null, 'secret-course', 'Hasło', 'correct horse', 'set', null, null, false,
  array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}');
select public.knowledge_share_save(null, 'old-course', 'Stary', null, 'clear', now() + interval '1 hour', null, false,
  array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}');
select public.knowledge_share_save(null, 'quiz-only', 'Tylko quiz', null, 'clear', null, null, false,
  '{}', '{}', array['00000000-0000-0000-0000-00000000e002']::uuid[]);
reset role;
update public.knowledge_shares set expires_at = now() - interval '1 minute' where slug = 'old-course';

select is(public.knowledge_exam_limit(
  (select body from public.knowledge_reels where id = '00000000-0000-0000-0000-00000000e001'), 0),
  2, 'limit reads attempts of the first exam block');
select is(public.knowledge_exam_limit(
  (select body from public.knowledge_reels where id = '00000000-0000-0000-0000-00000000e001'), 1),
  3, 'limit reads attempts of the second block, also in a ~~~ fence');
select is(public.knowledge_exam_limit(
  (select body from public.knowledge_reels where id = '00000000-0000-0000-0000-00000000e001'), 2),
  null, 'limit is null for a block that does not exist');
select is(public.knowledge_exam_limit(
  (select body from public.knowledge_reels where id = '00000000-0000-0000-0000-00000000e003'), 0),
  10, 'limit is capped at 10');

-- Anonymous visitor of an open link.
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('a', 48), 'open-course', null, 1, 2, 5000, false) ->> 'savedTo',
  'device', 'anonymous result is saved to the device session');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('a', 48), 'open-course', null, 2, 2, 4000, false) ->> 'attempt',
  '2', 'attempt number is counted by the database');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('a', 48), 'open-course', null, 2, 2, 4000, false) ->> 'outcome',
  'attempts_exhausted', 'a third attempt of a 2-attempt exam is refused');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('b', 48), 'open-course', null, 0, 2, 100, true) ->> 'attempt',
  '1', 'another device session has its own attempts');
select is(
  public.knowledge_exam_attempts('00000000-0000-0000-0000-00000000e001', 0, repeat('a', 48), 'open-course', null) -> 'best' ->> 'score',
  '2', 'attempts answer returns the best score');
select is(
  public.knowledge_exam_attempts('00000000-0000-0000-0000-00000000e001', 1, repeat('a', 48), 'open-course', null) ->> 'attemptsUsed',
  '0', 'each exam block counts separately');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, 'not-hex', 'open-course', null, 1, 2, 5, false) ->> 'outcome',
  'invalid', 'a malformed session id is refused');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('c', 48), 'open-course', null, 3, 2, 5, false) ->> 'outcome',
  'invalid', 'a score above the total is refused');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 5, repeat('c', 48), 'open-course', null, 1, 2, 5, false) ->> 'outcome',
  'not_found', 'an exam that is not in the reel is refused');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e002', 0, repeat('c', 48), 'quiz-only', null, 1, 2, 5, false) ->> 'outcome',
  'not_found', 'a quiz reel has no exam to save');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('c', 48), 'quiz-only', null, 1, 2, 5, false) ->> 'outcome',
  'not_found', 'a reel outside the link selection is refused');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('c', 48), 'old-course', null, 1, 2, 5, false) ->> 'outcome',
  'expired', 'an expired link takes no results');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('c', 48), 'secret-course', null, 1, 2, 5, false) ->> 'outcome',
  'password_required', 'a protected link needs its password');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('c', 48), 'secret-course', 'nope nope', 1, 2, 5, false) ->> 'outcome',
  'wrong_password', 'a wrong password is refused');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('c', 48), 'secret-course', 'correct horse', 1, 2, 5, false) ->> 'savedTo',
  'device', 'the right password lets the result in');
select throws_ok(
  $$insert into public.knowledge_exam_results (reel_owner, reel_id, exam_index, session_id, attempt, score, total, duration_ms)
    values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e001', 0, repeat('d', 48), 1, 1, 2, 5)$$,
  '42501', null, 'anonymous cannot write the table directly');
select throws_ok(
  $$select count(*) from public.knowledge_exam_results$$,
  '42501', null, 'anonymous cannot read the table');
reset role;

-- Rate limit: 30 saves per session per hour (rows written directly as the owner of the table).
insert into public.knowledge_exam_results (reel_owner, reel_id, exam_index, session_id, attempt, score, total, duration_ms)
select '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e003', e, repeat('8', 48), n, 1, 2, 5
from generate_series(10, 11) e, generate_series(1, 10) n;
insert into public.knowledge_exam_results (reel_owner, reel_id, exam_index, session_id, attempt, score, total, duration_ms)
select '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e003', 12, repeat('8', 48), n, 1, 2, 5
from generate_series(1, 9) n;
insert into public.knowledge_exam_results (reel_owner, reel_id, exam_index, session_id, attempt, score, total, duration_ms)
select '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e003', e, repeat('9', 48), n, 1, 2, 5
from generate_series(10, 12) e, generate_series(1, 10) n;

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 1, repeat('8', 48), 'open-course', null, 1, 2, 5, false) ->> 'outcome',
  'ok', 'with 29 saves in the hour one more still works');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 1, repeat('8', 48), 'open-course', null, 1, 2, 5, false) ->> 'outcome',
  'rate_limited', 'the 31st save in an hour from one session is refused');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 1, repeat('9', 48), 'open-course', null, 1, 2, 5, false) ->> 'outcome',
  'rate_limited', 'a session at the limit stays refused');
reset role;

-- Signed-in taker: result goes to the account.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
set local role authenticated;
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 1, repeat('1', 48), 'open-course', null, 2, 2, 3000, false) ->> 'savedTo',
  'account', 'a signed-in taker saves to the account');
select is(
  (select count(*)::int from public.knowledge_exam_results), 1,
  'the taker reads only own results');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('1', 48), null, null, 1, 2, 3000, false) ->> 'outcome',
  'not_found', 'without a link a foreign reel is not reachable');
reset role;

-- Owner reads every result of the reels.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select cmp_ok(
  (select count(*)::int from public.knowledge_exam_results), '>', 5,
  'the owner reads the results of the own reels');
select is(
  public.knowledge_exam_submit('00000000-0000-0000-0000-00000000e001', 0, repeat('2', 48), null, null, 2, 2, 2000, false) ->> 'savedTo',
  'account', 'the owner saves a result on own reel without a link');
reset role;

select * from finish();
rollback;
