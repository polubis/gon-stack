-- A task takes 15 attachments (was 5): the table trigger (app uploads) and both
-- steps of the MCP upload ticket. Keep in step with ATTACHMENT_MAX_COUNT.
-- MCP comments are listed newest first, like the app and the task history.
-- `create or replace` keeps the grants of the replaced functions.

create or replace function public.limit_task_attachments()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    select count(*) from public.time_task_attachments
    where user_id = new.user_id and task_id = new.task_id
  ) >= 15 then
    raise exception 'Task attachment limit reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create or replace function public.mcp_request_upload(
  p_token text,
  p_task_id text,
  p_name text,
  p_mime text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
  v_ticket text;
  v_expires timestamptz := now() + interval '5 minutes';
begin
  if not exists (
    select 1 from public.time_tasks where user_id = v_user and id = p_task_id
  ) then
    return null;
  end if;
  if (
    select count(*) from public.time_task_attachments
    where user_id = v_user and task_id = p_task_id
  ) >= 15 then
    raise exception 'a task takes at most 15 attachments' using errcode = 'PT400';
  end if;
  delete from public.mcp_upload_tickets where expires_at < now() - interval '1 hour';
  v_ticket := 'parka_up_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.mcp_upload_tickets
    (ticket_hash, user_id, mcp_token_id, task_id, name, mime, expires_at)
  values (
    public.mcp_ticket_hash(v_ticket),
    v_user,
    nullif(current_setting('parka.mcp_token_id', true), '')::uuid,
    p_task_id, p_name, p_mime, v_expires
  );
  return jsonb_build_object('ticket', v_ticket, 'expiresAt', v_expires);
end;
$$;

create or replace function public.mcp_finish_upload(
  p_ticket text,
  p_id uuid,
  p_name text,
  p_size integer,
  p_mime text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.mcp_upload_tickets;
begin
  select * into v
  from public.mcp_upload_tickets
  where ticket_hash = public.mcp_ticket_hash(p_ticket)
    and claimed_at is not null
    and finished_at is null
    and claimed_at > now() - interval '10 minutes'
  for update;
  if v.ticket_hash is null then
    raise exception 'invalid ticket' using errcode = 'PT401';
  end if;
  if not exists (
    select 1 from public.time_tasks where user_id = v.user_id and id = v.task_id
  ) then
    raise exception 'task not found' using errcode = 'PT400';
  end if;
  if (
    select count(*) from public.time_task_attachments
    where user_id = v.user_id and task_id = v.task_id
  ) >= 15 then
    raise exception 'a task takes at most 15 attachments' using errcode = 'PT400';
  end if;
  perform set_config('parka.mcp_token_id', coalesce(v.mcp_token_id::text, ''), true);
  insert into public.time_task_attachments (user_id, id, task_id, name, size, mime)
  values (v.user_id, p_id, v.task_id, p_name, p_size, p_mime);
  update public.mcp_upload_tickets set finished_at = now()
  where ticket_hash = v.ticket_hash;
  perform realtime.send(
    jsonb_build_object('domain', 'time'),
    'changed',
    'data-changes:' || v.user_id::text,
    true
  );
  return jsonb_build_object(
    'userId', v.user_id, 'id', p_id, 'name', p_name, 'size', p_size, 'mime', p_mime
  );
end;
$$;

create or replace function public.mcp_list_task_comments(p_token text, p_task_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public.mcp_user(p_token);
begin
  if not exists (
    select 1 from public.time_tasks where user_id = v_user and id = p_task_id
  ) then
    return null;
  end if;
  return jsonb_build_object(
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'body', c.body,
        'createdAt', c.created_at,
        'editedAt', c.edited_at,
        'author', case when c.bot_ref is null then 'owner' else 'bot' end,
        'botName', coalesce(t.name, c.bot_name),
        'botRef', c.bot_ref
      ) order by c.created_at desc, c.id desc)
      from public.time_task_comments c
      left join public.mcp_tokens t on t.id = c.mcp_token_id
      where c.user_id = v_user and c.task_id = p_task_id
    ), '[]'::jsonb)
  );
end;
$$;
