-- Long free-text limits grow by half: task and rule/template descriptions
-- 5000 -> 7500, task comments 2000 -> 3000, knowledge descriptions
-- 500 -> 750, reel bodies 8000 -> 12000, and the text kept per history
-- value 500 -> 750. Short fields (names, titles, tags) stay.

alter table public.time_tasks
  drop constraint time_tasks_description_check,
  add constraint time_tasks_description_check
    check (char_length(description) between 1 and 7500);

alter table public.time_recurring
  drop constraint time_recurring_description_check,
  add constraint time_recurring_description_check
    check (char_length(description) between 1 and 7500);

alter table public.time_templates
  drop constraint time_templates_description_check,
  add constraint time_templates_description_check
    check (char_length(description) between 1 and 7500);

alter table public.time_task_comments
  drop constraint time_task_comments_body_check,
  add constraint time_task_comments_body_check
    check (char_length(btrim(body)) between 1 and 3000);

alter table public.time_task_history
  drop constraint time_task_history_old_value_check,
  add constraint time_task_history_old_value_check
    check (char_length(old_value) <= 750),
  drop constraint time_task_history_new_value_check,
  add constraint time_task_history_new_value_check
    check (char_length(new_value) <= 750);

alter table public.knowledge_catalogs
  drop constraint knowledge_catalogs_description_check,
  add constraint knowledge_catalogs_description_check
    check (char_length(description) <= 750);

alter table public.knowledge_topics
  drop constraint knowledge_topics_description_check,
  add constraint knowledge_topics_description_check
    check (char_length(description) <= 750);

alter table public.knowledge_reels
  drop constraint knowledge_reels_body_check,
  add constraint knowledge_reels_body_check
    check (char_length(btrim(body)) between 1 and 12000);

-- Same signatures: the grants of the originals stay.

create or replace function public.record_task_history(
  p_user uuid,
  p_task text,
  p_kind text,
  p_field text default null,
  p_old text default null,
  p_new text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token uuid := nullif(current_setting('parka.mcp_token_id', true), '')::uuid;
  v_name text;
begin
  -- Cascades from a deleted task must not write history for it.
  if not exists (
    select 1 from public.time_tasks where user_id = p_user and id = p_task
  ) then
    return;
  end if;
  if v_token is not null then
    select t.name into v_name from public.mcp_tokens t where t.id = v_token;
  end if;
  insert into public.time_task_history
    (user_id, task_id, kind, field, old_value, new_value,
     mcp_token_id, bot_name, bot_ref)
  values
    (p_user, p_task, p_kind, p_field, left(p_old, 750), left(p_new, 750),
     case when v_name is null then null else v_token end,
     v_name,
     case when v_name is null then null
          else substr(replace(v_token::text, '-', ''), 1, 8) end);
end;
$$;

create or replace function public.mcp_add_task_comment(
  p_token text,
  p_task_id text,
  p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_token_id uuid;
  v_name text;
  v_row public.time_task_comments;
begin
  if p_body is null or char_length(btrim(p_body)) not between 1 and 3000 then
    raise exception 'comment must be 1 to 3000 characters' using errcode = 'PT400';
  end if;
  if not exists (
    select 1 from public.time_tasks where user_id = v_user and id = p_task_id
  ) then
    return null;
  end if;

  select t.id, t.name into v_token_id, v_name
  from public.mcp_tokens t
  where t.token_hash = encode(sha256(convert_to(p_token, 'utf8')), 'hex');

  begin
    insert into public.time_task_comments
      (user_id, task_id, body, mcp_token_id, bot_name, bot_ref)
    values
      (v_user, p_task_id, btrim(p_body), v_token_id, v_name,
       substr(replace(v_token_id::text, '-', ''), 1, 8))
    returning * into v_row;
  exception when check_violation then
    raise exception 'a task takes at most 200 comments' using errcode = 'PT400';
  end;

  return jsonb_build_object(
    'id', v_row.id,
    'body', v_row.body,
    'createdAt', v_row.created_at,
    'editedAt', v_row.edited_at,
    'author', 'bot',
    'botName', v_row.bot_name,
    'botRef', v_row.bot_ref
  );
end;
$$;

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
  if not exists (
    select 1 from public.knowledge_topics
    where user_id = v_user and id = p_topic_id) then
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

create or replace function public.mcp_update_knowledge_reel(
  p_token text, p_id uuid, p_patch jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
begin
  update public.knowledge_reels r set
    body = case when p_patch ? 'body' then p_patch->>'body' else r.body end,
    position = case when p_patch ? 'position' then (p_patch->>'position')::int else r.position end
  where r.user_id = v_user and r.id = p_id;
  if not found then return null; end if;
  return public.mcp_knowledge_reel_json(v_user, p_id);
exception when check_violation then
  raise exception 'A reel needs a body of 1 to 12000 characters' using errcode = 'PT400';
end;
$$;
