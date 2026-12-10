-- Knowledge sharing: an owner publishes a tree of catalogs, topics (lessons) and
-- reels behind a link. The link is read WITHOUT a session through one function
-- (`knowledge_share_open`, security definer, granted to anon); nothing else is
-- reachable anonymously and the owner tables stay owner-only (RLS).
--
-- Access rules of a link (all optional, they combine, the first one hit ends access):
--   - password: bcrypt hash, never readable through the API; 5 wrong tries lock
--     the link for 5 minutes;
--   - expires_at: time limit;
--   - max_views: limit of successful opens (`view_count` counts them).
-- Selection: a catalog item shares everything inside (also what is added later),
-- a topic item shares all its reels, a reel item shares that reel only.

create table public.knowledge_shares (
  user_id uuid not null references auth.users (id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  -- Global, lower case: it is the public address `/share/<slug>`.
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  password_hash text,
  has_password boolean generated always as (password_hash is not null) stored,
  expires_at timestamptz,
  max_views integer check (max_views between 1 and 1000000),
  view_count integer not null default 0 check (view_count >= 0),
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create unique index knowledge_shares_slug_idx on public.knowledge_shares (slug);

create table public.knowledge_share_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  share_id uuid not null,
  catalog_id uuid,
  topic_id uuid,
  reel_id uuid,
  -- Exactly one target per row.
  constraint knowledge_share_items_one_target check (
    num_nonnulls(catalog_id, topic_id, reel_id) = 1
  ),
  foreign key (user_id, share_id)
    references public.knowledge_shares (user_id, id) on delete cascade,
  -- Deleting the shared thing drops it from the link.
  foreign key (user_id, catalog_id)
    references public.knowledge_catalogs (user_id, id) on delete cascade,
  foreign key (user_id, topic_id)
    references public.knowledge_topics (user_id, id) on delete cascade,
  foreign key (user_id, reel_id)
    references public.knowledge_reels (user_id, id) on delete cascade
);
create unique index knowledge_share_items_catalog_idx
  on public.knowledge_share_items (share_id, catalog_id) where catalog_id is not null;
create unique index knowledge_share_items_topic_idx
  on public.knowledge_share_items (share_id, topic_id) where topic_id is not null;
create unique index knowledge_share_items_reel_idx
  on public.knowledge_share_items (share_id, reel_id) where reel_id is not null;
create index knowledge_share_items_owner_idx
  on public.knowledge_share_items (user_id, share_id);

create trigger knowledge_shares_touch
  before update on public.knowledge_shares
  for each row execute function public.knowledge_touch();

alter table public.knowledge_shares enable row level security;
alter table public.knowledge_share_items enable row level security;

create policy knowledge_shares_owner on public.knowledge_shares
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy knowledge_share_items_owner on public.knowledge_share_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- The hash, the lock and the attempt counter never leave the database.
-- Writes go through `knowledge_share_save` (it hashes), deletes are direct.
revoke all on table public.knowledge_shares from public, anon, authenticated;
revoke all on table public.knowledge_share_items from public, anon, authenticated;
grant select (
  user_id, id, slug, name, has_password, expires_at, max_views, view_count,
  created_at, updated_at
) on public.knowledge_shares to authenticated;
grant delete on public.knowledge_shares to authenticated;
grant select on public.knowledge_share_items to authenticated;

-- At most 30 links per account; also guards concurrent creates.
create function public.knowledge_shares_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 1));
  if (select count(*) from public.knowledge_shares where user_id = new.user_id) >= 30 then
    raise exception 'share limit reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger knowledge_shares_limit
  before insert on public.knowledge_shares
  for each row execute function public.knowledge_shares_limit();

-- Creates (p_id null) or edits a link of the caller and replaces its selection.
-- p_password_mode: 'keep' (edit only), 'set' (hash p_password) or 'clear'.
-- Returns the id. A taken slug raises 23505; a foreign id in the selection 23503.
create function public.knowledge_share_save(
  p_id uuid,
  p_slug text,
  p_name text,
  p_password text,
  p_password_mode text,
  p_expires_at timestamptz,
  p_max_views integer,
  p_reset_views boolean,
  p_catalogs uuid[],
  p_topics uuid[],
  p_reels uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_id uuid := p_id;
  v_hash text;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = 'PT401';
  end if;
  if p_password_mode not in ('keep', 'set', 'clear') then
    raise exception 'invalid password mode' using errcode = '22023';
  end if;
  if p_password_mode = 'set' and (p_password is null or char_length(p_password) < 8) then
    raise exception 'password too short' using errcode = '22023';
  end if;
  if v_slug = '' then
    v_slug := encode(extensions.gen_random_bytes(8), 'hex');
  end if;
  if cardinality(coalesce(p_catalogs, '{}')) + cardinality(coalesce(p_topics, '{}'))
     + cardinality(coalesce(p_reels, '{}')) > 500 then
    raise exception 'selection too large' using errcode = '22023';
  end if;

  if p_password_mode = 'set' then
    v_hash := extensions.crypt(p_password, extensions.gen_salt('bf', 10));
  end if;

  if v_id is null then
    insert into public.knowledge_shares (
      user_id, slug, name, password_hash, expires_at, max_views
    ) values (
      v_user, v_slug, btrim(p_name), v_hash, p_expires_at, p_max_views
    ) returning id into v_id;
  else
    update public.knowledge_shares s
    set slug = v_slug,
        name = btrim(p_name),
        password_hash = case p_password_mode
          when 'set' then v_hash
          when 'clear' then null
          else s.password_hash end,
        failed_attempts = case when p_password_mode = 'keep' then s.failed_attempts else 0 end,
        locked_until = case when p_password_mode = 'keep' then s.locked_until else null end,
        expires_at = p_expires_at,
        max_views = p_max_views,
        view_count = case when coalesce(p_reset_views, false) then 0 else s.view_count end
    where s.user_id = v_user and s.id = v_id;
    if not found then
      raise exception 'share not found' using errcode = 'P0002';
    end if;
    delete from public.knowledge_share_items
    where user_id = v_user and share_id = v_id;
  end if;

  insert into public.knowledge_share_items (user_id, share_id, catalog_id)
  select v_user, v_id, c from unnest(coalesce(p_catalogs, '{}')) as c group by c;
  insert into public.knowledge_share_items (user_id, share_id, topic_id)
  select v_user, v_id, t from unnest(coalesce(p_topics, '{}')) as t group by t;
  insert into public.knowledge_share_items (user_id, share_id, reel_id)
  select v_user, v_id, r from unnest(coalesce(p_reels, '{}')) as r group by r;

  return v_id;
end;
$$;
revoke all on function public.knowledge_share_save(
  uuid, text, text, text, text, timestamptz, integer, boolean, uuid[], uuid[], uuid[]
) from public, anon;
grant execute on function public.knowledge_share_save(
  uuid, text, text, text, text, timestamptz, integer, boolean, uuid[], uuid[], uuid[]
) to authenticated;

-- The anonymous read. One call = one view when it returns the content.
-- Never raises for a bad link: the outcome says what happened and no outcome
-- other than 'ok' carries data. Failed and password-less probes never count.
create function public.knowledge_share_open(p_slug text, p_password text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  s public.knowledge_shares%rowtype;
  v_content jsonb;
  v_views integer;
begin
  if v_slug !~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$' then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  select * into s from public.knowledge_shares where slug = v_slug for update;
  if not found then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  if s.expires_at is not null and s.expires_at <= now() then
    return jsonb_build_object('outcome', 'expired');
  end if;
  if s.max_views is not null and s.view_count >= s.max_views then
    return jsonb_build_object('outcome', 'exhausted');
  end if;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object(
      'outcome', 'locked',
      'retryAfter', ceil(extract(epoch from (s.locked_until - now())))::integer
    );
  end if;

  if s.password_hash is not null then
    if p_password is null or p_password = '' or char_length(p_password) > 200 then
      return jsonb_build_object('outcome', 'password_required');
    end if;
    if extensions.crypt(p_password, s.password_hash) <> s.password_hash then
      if s.failed_attempts + 1 >= 5 then
        update public.knowledge_shares
        set failed_attempts = 0, locked_until = now() + interval '5 minutes'
        where user_id = s.user_id and id = s.id;
      else
        update public.knowledge_shares
        set failed_attempts = failed_attempts + 1
        where user_id = s.user_id and id = s.id;
      end if;
      return jsonb_build_object('outcome', 'wrong_password');
    end if;
  end if;

  update public.knowledge_shares
  set view_count = view_count + 1, failed_attempts = 0, locked_until = null
  where user_id = s.user_id and id = s.id
  returning view_count into v_views;

  select coalesce(jsonb_agg(c.node order by c.position, c.created_at), '[]'::jsonb)
  into v_content
  from (
    select
      cat.position,
      cat.created_at,
      jsonb_build_object(
        'id', cat.id,
        'name', cat.name,
        'description', cat.description,
        'topics', (
          select coalesce(jsonb_agg(t.node order by t.position, t.created_at), '[]'::jsonb)
          from (
            select
              top.position,
              top.created_at,
              jsonb_build_object(
                'id', top.id,
                'title', top.title,
                'description', top.description,
                'reels', (
                  select coalesce(
                    jsonb_agg(
                      jsonb_build_object('id', r.id, 'body', r.body)
                      order by r.position, r.created_at
                    ),
                    '[]'::jsonb
                  )
                  from public.knowledge_reels r
                  where r.user_id = s.user_id
                    and r.topic_id = top.id
                    and (
                      cat_all
                      or top_all
                      or exists (
                        select 1 from public.knowledge_share_items i
                        where i.user_id = s.user_id and i.share_id = s.id
                          and i.reel_id = r.id
                      )
                    )
                )
              ) as node
            from (
              select
                t0.*,
                (exists (
                  select 1 from public.knowledge_share_items i
                  where i.user_id = s.user_id and i.share_id = s.id
                    and i.catalog_id = t0.catalog_id
                )) as cat_all,
                (exists (
                  select 1 from public.knowledge_share_items i
                  where i.user_id = s.user_id and i.share_id = s.id
                    and i.topic_id = t0.id
                )) as top_all
              from public.knowledge_topics t0
              where t0.user_id = s.user_id and t0.catalog_id = cat.id
            ) top
            where cat_all or top_all or exists (
              select 1
              from public.knowledge_share_items i
              join public.knowledge_reels r
                on r.user_id = i.user_id and r.id = i.reel_id
              where i.user_id = s.user_id and i.share_id = s.id
                and r.topic_id = top.id
            )
          ) t
        )
      ) as node
    from public.knowledge_catalogs cat
    where cat.user_id = s.user_id
      and (
        exists (
          select 1 from public.knowledge_share_items i
          where i.user_id = s.user_id and i.share_id = s.id and i.catalog_id = cat.id
        )
        or exists (
          select 1
          from public.knowledge_share_items i
          join public.knowledge_topics t1
            on t1.user_id = i.user_id and t1.id = i.topic_id
          where i.user_id = s.user_id and i.share_id = s.id and t1.catalog_id = cat.id
        )
        or exists (
          select 1
          from public.knowledge_share_items i
          join public.knowledge_reels r1
            on r1.user_id = i.user_id and r1.id = i.reel_id
          join public.knowledge_topics t2
            on t2.user_id = r1.user_id and t2.id = r1.topic_id
          where i.user_id = s.user_id and i.share_id = s.id and t2.catalog_id = cat.id
        )
      )
  ) c;

  return jsonb_build_object(
    'outcome', 'ok',
    'data', jsonb_build_object(
      'name', s.name,
      'expiresAt', s.expires_at,
      'remainingViews', case when s.max_views is null then null else s.max_views - v_views end,
      'catalogs', v_content
    )
  );
end;
$$;
revoke all on function public.knowledge_share_open(text, text) from public;
grant execute on function public.knowledge_share_open(text, text) to anon, authenticated;
