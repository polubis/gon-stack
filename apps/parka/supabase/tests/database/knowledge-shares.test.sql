-- Knowledge sharing at the database: owner-only tables, the hash never readable,
-- the anonymous open function (selection tree, password, lock after failures,
-- time limit, view limit and their combination), cascades and slug rules.
-- Run: `pnpm db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(69);

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@parka.test'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-b@parka.test');

insert into public.knowledge_catalogs (user_id, id, name, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c001', 'Backend', 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c003', 'Frontend', 1),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000c004', 'Prywatny', 2),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-00000000c002', 'Cudzy', 0);
insert into public.knowledge_topics (user_id, id, catalog_id, title, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000c001', 'RLS', 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000d003', '00000000-0000-0000-0000-00000000c001', 'Indeksy', 1),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000d004', '00000000-0000-0000-0000-00000000c003', 'Hooki', 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000d005', '00000000-0000-0000-0000-00000000c004', 'Sekret', 0),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-00000000d002', '00000000-0000-0000-0000-00000000c002', 'Cudzy', 0);
insert into public.knowledge_reels (user_id, id, topic_id, body, position) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000d001', 'polityki', 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e003', '00000000-0000-0000-0000-00000000d001', 'role', 1),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e004', '00000000-0000-0000-0000-00000000d003', 'btree', 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e005', '00000000-0000-0000-0000-00000000d004', 'useState', 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e006', '00000000-0000-0000-0000-00000000d005', 'haslo do banku', 0),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-00000000d002', 'cudze', 0);

-- Owner A creates links through the API role.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select lives_ok(
  $$select public.knowledge_share_save(null, 'whole-backend', 'Cały backend', null, 'clear', null, null, false,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  'owner A shares a whole catalog');
select lives_ok(
  $$select public.knowledge_share_save(null, 'one-reel', 'Jedna rolka', null, 'clear', null, null, false,
    '{}', '{}', array['00000000-0000-0000-0000-00000000e003']::uuid[])$$,
  'owner A shares a single reel');
select lives_ok(
  $$select public.knowledge_share_save(null, 'mixed-tree', 'Mieszane', null, 'clear', null, null, false,
    array['00000000-0000-0000-0000-00000000c003']::uuid[],
    array['00000000-0000-0000-0000-00000000d003']::uuid[],
    array['00000000-0000-0000-0000-00000000e001']::uuid[])$$,
  'owner A mixes catalog, topic and reel items');
select lives_ok(
  $$select public.knowledge_share_save(null, 'locked-link', 'Z hasłem', 'correct horse', 'set', null, null, false,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  'owner A protects a link with a password');
select lives_ok(
  $$select public.knowledge_share_save(null, 'two-views', 'Dwa wejścia', null, 'clear', null, 2, false,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  'owner A limits a link to two views');
select lives_ok(
  $$select public.knowledge_share_save(null, 'past-link', 'Wygasły', null, 'clear', now() - interval '1 minute', null, false,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  'owner A can store a link already past its time');
select lives_ok(
  $$select public.knowledge_share_save(null, 'combo-link', 'Wszystko naraz', 'tajne-haslo', 'set', now() + interval '1 day', 1, false,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  'password, time and view limits combine');
select lives_ok(
  $$select public.knowledge_share_save(null, null, 'Bez adresu', null, 'clear', null, null, false,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  'a link without a slug gets a random one');

select is(
  (select count(*)::int from public.knowledge_shares where length(slug) = 16 and slug ~ '^[0-9a-f]+$'),
  1, 'the generated slug is 16 hex characters');

-- Rules of saving.
select throws_ok(
  $$select public.knowledge_share_save(null, 'whole-backend', 'Dubel', null, 'clear', null, null, false,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  '23505', null, 'a slug is unique');
select throws_ok(
  $$select public.knowledge_share_save(null, 'WHOLE-BACKEND', 'Dubel', null, 'clear', null, null, false,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  '23505', null, 'a slug is unique ignoring case');
select throws_ok(
  $$select public.knowledge_share_save(null, 'bad slug!', 'X', null, 'clear', null, null, false, '{}', '{}', '{}')$$,
  '23514', null, 'a slug takes only letters, digits and dashes');
select throws_ok(
  $$select public.knowledge_share_save(null, 'ab', 'X', null, 'clear', null, null, false, '{}', '{}', '{}')$$,
  '23514', null, 'a slug has at least three characters');
select throws_ok(
  $$select public.knowledge_share_save(null, '-dash-edge-', 'X', null, 'clear', null, null, false, '{}', '{}', '{}')$$,
  '23514', null, 'a slug cannot start or end with a dash');
select throws_ok(
  $$select public.knowledge_share_save(null, 'foreign-tree', 'X', null, 'clear', null, null, false,
    array['00000000-0000-0000-0000-00000000c002']::uuid[], '{}', '{}')$$,
  '23503', null, 'a catalog of another owner cannot be shared');
select throws_ok(
  $$select public.knowledge_share_save(null, 'foreign-reel', 'X', null, 'clear', null, null, false,
    '{}', '{}', array['00000000-0000-0000-0000-00000000e002']::uuid[])$$,
  '23503', null, 'a reel of another owner cannot be shared');
select throws_ok(
  $$select public.knowledge_share_save(null, 'short-pass', 'X', 'short', 'set', null, null, false, '{}', '{}', '{}')$$,
  '22023', null, 'a password shorter than 8 characters is refused');
select throws_ok(
  $$select public.knowledge_share_save(null, 'zero-views', 'X', null, 'clear', null, 0, false, '{}', '{}', '{}')$$,
  '23514', null, 'a view limit below one is refused');
select throws_ok(
  $$select public.knowledge_share_save('00000000-0000-0000-0000-00000000ffff', 'ghost-link', 'X', null, 'keep', null, null, false, '{}', '{}', '{}')$$,
  'P0002', null, 'editing an unknown link fails');

-- Owner sees the link but never the hash.
select is((select count(*)::int from public.knowledge_shares), 8, 'owner A sees own links');
select ok(
  (select has_password from public.knowledge_shares where slug = 'locked-link'),
  'owner A sees that a link has a password');
select throws_ok(
  $$select password_hash from public.knowledge_shares$$,
  '42501', null, 'the password hash is not readable through the API');
select throws_ok(
  $$select failed_attempts from public.knowledge_shares$$,
  '42501', null, 'the attempt counter is not readable through the API');
select throws_ok(
  $$update public.knowledge_shares set password_hash = null$$,
  '42501', null, 'the API role cannot write links directly');
select throws_ok(
  $$insert into public.knowledge_shares (user_id, slug, name) values ('00000000-0000-0000-0000-0000000000a1', 'direct-insert', 'X')$$,
  '42501', null, 'the API role cannot insert links directly');

-- Owner B sees and edits nothing of A.
select set_config('test.share_id', (select id::text from public.knowledge_shares where slug = 'whole-backend'), true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select is((select count(*)::int from public.knowledge_shares), 0, 'owner B sees no links of A');
select is((select count(*)::int from public.knowledge_share_items), 0, 'owner B sees no link items of A');
select throws_ok(
  $$select public.knowledge_share_save(current_setting('test.share_id')::uuid, 'hijack', 'X', null, 'clear', null, null, false, '{}', '{}', '{}')$$,
  'P0002', null, 'owner B cannot edit a link of A');
delete from public.knowledge_shares where slug = 'whole-backend';

-- Anonymous role: only the open function.
reset role;
set local role anon;
select throws_ok(
  $$select count(*) from public.knowledge_shares$$,
  '42501', null, 'anon cannot read links');
select throws_ok(
  $$select count(*) from public.knowledge_share_items$$,
  '42501', null, 'anon cannot read link items');
select throws_ok(
  $$select public.knowledge_share_save(null, 'anon-link', 'X', null, 'clear', null, null, false, '{}', '{}', '{}')$$,
  '42501', null, 'anon cannot create links');

-- Whole catalog: everything inside, nothing else.
select is(
  public.knowledge_share_open('whole-backend') ->> 'outcome', 'ok', 'anon opens a public link');
select is(
  (select jsonb_agg(c ->> 'name') from jsonb_array_elements(public.knowledge_share_open('whole-backend') -> 'data' -> 'catalogs') c),
  '["Backend"]'::jsonb, 'a shared catalog shows only itself');
select is(
  (select jsonb_agg(r ->> 'body' order by r ->> 'body')
   from jsonb_array_elements(public.knowledge_share_open('whole-backend') -> 'data' -> 'catalogs') c,
        jsonb_array_elements(c -> 'topics') t,
        jsonb_array_elements(t -> 'reels') r),
  '["btree", "polityki", "role"]'::jsonb, 'a shared catalog includes all its topics and reels');
select is(
  public.knowledge_share_open('whole-backend')::text like '%haslo do banku%', false,
  'content of unshared catalogs never leaks');
select ok(
  not (public.knowledge_share_open('whole-backend') ? 'userId')
  and (public.knowledge_share_open('whole-backend')::text !~ '00000000-0000-0000-0000-0000000000a1'),
  'the owner id is not exposed');

-- Single reel: its topic and catalog appear, siblings do not.
select is(
  (select jsonb_agg(r ->> 'body')
   from jsonb_array_elements(public.knowledge_share_open('one-reel') -> 'data' -> 'catalogs') c,
        jsonb_array_elements(c -> 'topics') t,
        jsonb_array_elements(t -> 'reels') r),
  '["role"]'::jsonb, 'a shared reel hides its siblings');

-- Mixed tree.
select is(
  (select jsonb_agg(t ->> 'title' order by t ->> 'title')
   from jsonb_array_elements(public.knowledge_share_open('mixed-tree') -> 'data' -> 'catalogs') c,
        jsonb_array_elements(c -> 'topics') t),
  '["Hooki", "Indeksy", "RLS"]'::jsonb, 'catalog, topic and reel items form one tree');

-- Unknown, malformed and case.
select is(public.knowledge_share_open('does-not-exist') ->> 'outcome', 'not_found', 'an unknown slug is not found');
select is(public.knowledge_share_open('%%%') ->> 'outcome', 'not_found', 'a malformed slug is not found');
select is(public.knowledge_share_open(null) ->> 'outcome', 'not_found', 'a null slug is not found');
select is(public.knowledge_share_open('WHOLE-BACKEND') ->> 'outcome', 'ok', 'the slug is case-insensitive');

-- Password.
select is(public.knowledge_share_open('locked-link') ->> 'outcome', 'password_required', 'a protected link asks for the password');
select is(public.knowledge_share_open('locked-link') ? 'data', false, 'no data without the password');
select is(public.knowledge_share_open('locked-link', 'nope-nope') ->> 'outcome', 'wrong_password', 'a wrong password is refused');
select is(public.knowledge_share_open('locked-link', 'correct horse') ->> 'outcome', 'ok', 'the right password opens the link');

-- Time and views.
select is(public.knowledge_share_open('past-link') ->> 'outcome', 'expired', 'an expired link is closed');
select is(public.knowledge_share_open('two-views') -> 'data' ->> 'remainingViews', '1', 'first view leaves one');
select is(public.knowledge_share_open('two-views') -> 'data' ->> 'remainingViews', '0', 'second view leaves none');
select is(public.knowledge_share_open('two-views') ->> 'outcome', 'exhausted', 'the third view is refused');

-- Combination: password, time and views all hold.
select is(public.knowledge_share_open('combo-link') ->> 'outcome', 'password_required', 'combined link asks for the password');
select is(public.knowledge_share_open('combo-link', 'tajne-haslo') ->> 'outcome', 'ok', 'combined link opens inside every limit');
select is(public.knowledge_share_open('combo-link', 'tajne-haslo') ->> 'outcome', 'exhausted', 'combined link stops at its view limit');

reset role;

-- Counting: failed and password-less probes never use a view.
select is(
  (select view_count from public.knowledge_shares where slug = 'locked-link'), 1,
  'only the successful open of a protected link counted');

-- Lock after five failures; the right password is refused while locked.
set local role anon;
select public.knowledge_share_open('locked-link', 'wrong-1');
select public.knowledge_share_open('locked-link', 'wrong-2');
select public.knowledge_share_open('locked-link', 'wrong-3');
select public.knowledge_share_open('locked-link', 'wrong-4');
select is(public.knowledge_share_open('locked-link', 'wrong-5') ->> 'outcome', 'wrong_password', 'the fifth wrong try is still a wrong password');
select is(public.knowledge_share_open('locked-link', 'correct horse') ->> 'outcome', 'locked', 'the link locks after five failures, even for the right password');
select ok(
  (public.knowledge_share_open('locked-link', 'correct horse') ->> 'retryAfter')::int between 1 and 300,
  'the lock says how long to wait');

reset role;
update public.knowledge_shares set locked_until = now() - interval '1 second' where slug = 'locked-link';
set local role anon;
select is(public.knowledge_share_open('locked-link', 'correct horse') ->> 'outcome', 'ok', 'the lock ends by itself');
reset role;

-- Hash is bcrypt, not the password.
select ok(
  (select password_hash like '$2a$10$%' and password_hash <> 'correct horse' from public.knowledge_shares where slug = 'locked-link'),
  'the password is stored as a bcrypt hash');

-- Edit: keep / replace / clear the password, reset views, change the selection.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok(
  $$select public.knowledge_share_save((select id from public.knowledge_shares where slug = 'locked-link'), 'locked-link', 'Z hasłem', null, 'keep', null, null, false,
    '{}', array['00000000-0000-0000-0000-00000000d001']::uuid[], '{}')$$,
  'editing with keep leaves the password');
reset role;
select ok(
  (select password_hash is not null from public.knowledge_shares where slug = 'locked-link'),
  'keep did not drop the password');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok(
  $$select public.knowledge_share_save((select id from public.knowledge_shares where slug = 'two-views'), 'two-views', 'Dwa wejścia', null, 'clear', null, 2, true,
    array['00000000-0000-0000-0000-00000000c001']::uuid[], '{}', '{}')$$,
  'editing can reset the view counter');
select is((select view_count from public.knowledge_shares where slug = 'two-views'), 0, 'the counter is back to zero');
select lives_ok(
  $$select public.knowledge_share_save((select id from public.knowledge_shares where slug = 'locked-link'), 'locked-link', 'Z hasłem', null, 'clear', null, null, false,
    '{}', array['00000000-0000-0000-0000-00000000d001']::uuid[], '{}')$$,
  'editing can clear the password');
reset role;
set local role anon;
select is(public.knowledge_share_open('locked-link') ->> 'outcome', 'ok', 'a cleared password opens without one');
select is(
  (select jsonb_agg(t ->> 'title')
   from jsonb_array_elements(public.knowledge_share_open('locked-link') -> 'data' -> 'catalogs') c,
        jsonb_array_elements(c -> 'topics') t),
  '["RLS"]'::jsonb, 'editing replaced the selection');
reset role;

-- Cascades: deleting the shared things empties the link.
delete from public.knowledge_catalogs where id = '00000000-0000-0000-0000-00000000c001';
select is(
  (select count(*)::int from public.knowledge_share_items where catalog_id = '00000000-0000-0000-0000-00000000c001'),
  0, 'deleting a catalog drops it from every link');
select is(
  (select count(*)::int from public.knowledge_share_items i join public.knowledge_shares s on s.id = i.share_id where s.slug = 'one-reel'),
  0, 'deleting the topic removes its reel items');
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1';
select is(
  (select count(*)::int from public.knowledge_shares where user_id = '00000000-0000-0000-0000-0000000000a1'),
  0, 'deleting the owner removes the links');

select * from finish();
rollback;
