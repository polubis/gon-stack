-- Task templates: a saved setup (title, description, category, priority, hour)
-- that prefills the add-task form. Private per owner, never shown on the board.
-- A template keeps its category and priority like a task does (`on delete
-- restrict`), so a used one cannot be removed from under it.

create table public.time_templates (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  title text not null check (char_length(title) between 1 and 160),
  -- null or non-empty: the server stores "nothing" as null
  description text check (char_length(description) between 1 and 5000),
  category_id text not null,
  priority_id text not null,
  -- null = lasts the whole day
  at time,
  created_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint time_templates_category_fk
    foreign key (user_id, category_id)
    references public.time_categories (user_id, id) on delete restrict,
  constraint time_templates_priority_fk
    foreign key (user_id, priority_id)
    references public.time_priorities (user_id, id) on delete restrict
);
create index time_templates_category_idx on public.time_templates (user_id, category_id);
create index time_templates_priority_idx on public.time_templates (user_id, priority_id);

alter table public.time_templates enable row level security;
create policy time_templates_owner on public.time_templates
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
