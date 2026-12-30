-- Parallel reel, category and catalog creation through MCP takes distinct
-- positions (VYB-1467). Each read max + 1 without a lock.
--
-- Backward compatible: same signatures, so grants stay and the deployed worker
-- needs no change.

create or replace function public.mcp_create_knowledge_reel(
  p_token text, p_topic_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_id uuid;
begin
  -- Reel creations of one topic queue here, so each sees the positions the
  -- previous one took. `no key` leaves foreign key checks unblocked.
  perform 1 from public.knowledge_topics
  where user_id = v_user and id = p_topic_id
  for no key update;
  if not found then
    return null;
  end if;
  insert into public.knowledge_reels (user_id, topic_id, body, position)
  values (
    v_user, p_topic_id, p_body,
    coalesce((select max(position) + 1 from public.knowledge_reels
              where user_id = v_user and topic_id = p_topic_id), 0))
  returning id into v_id;
  return public.mcp_knowledge_reel_json(v_user, v_id);
exception when check_violation then
  raise exception 'A reel needs a body of 1 to 12000 characters' using errcode = 'PT400';
end;
$$;

create or replace function public.mcp_create_knowledge_category(
  p_token text, p_name text, p_color text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_row public.knowledge_categories;
begin
  -- Categories and catalogs have no parent row to lock: creations of one owner
  -- queue on an advisory lock held until commit.
  perform pg_advisory_xact_lock(
    hashtextextended('knowledge_categories:' || v_user, 0));
  insert into public.knowledge_categories (user_id, name, color, position)
  values (
    v_user, p_name, coalesce(p_color, '#6366f1'),
    coalesce((select max(position) + 1 from public.knowledge_categories
              where user_id = v_user), 0))
  returning * into v_row;
  return jsonb_build_object('id', v_row.id, 'name', v_row.name,
    'color', v_row.color, 'position', v_row.position, 'catalogCount', 0);
exception
  when unique_violation then
    raise exception 'A category with this name already exists' using errcode = 'PT400';
  when check_violation then
    raise exception 'Invalid category name or colour' using errcode = 'PT400';
end;
$$;

create or replace function public.mcp_create_knowledge_catalog(
  p_token text, p_name text, p_category_id uuid default null,
  p_description text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_id uuid;
begin
  -- Categories and catalogs have no parent row to lock: creations of one owner
  -- queue on an advisory lock held until commit.
  perform pg_advisory_xact_lock(
    hashtextextended('knowledge_catalogs:' || v_user, 0));
  if p_category_id is not null and not exists (
    select 1 from public.knowledge_categories
    where user_id = v_user and id = p_category_id) then
    return null;
  end if;
  insert into public.knowledge_catalogs
    (user_id, category_id, name, description, position)
  values (
    v_user, p_category_id, p_name, coalesce(p_description, ''),
    coalesce((select max(position) + 1 from public.knowledge_catalogs
              where user_id = v_user), 0))
  returning id into v_id;
  return public.mcp_knowledge_catalog_json(v_user, v_id);
exception when check_violation then
  raise exception 'Invalid catalog name or description' using errcode = 'PT400';
end;
$$;
