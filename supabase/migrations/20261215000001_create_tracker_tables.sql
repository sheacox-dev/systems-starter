-- =====================================================================
-- Problem Tracker: tables
--
-- Every table has a user_id, and every primary key starts with it.
--   * Problem ids come from the app and travel inside JSON backups. If two
--     people import the same backup, (user_id, id) keeps them separate.
--   * Child tables point at problems (user_id, id), so a comment can never
--     be attached to another person's problem.
--
-- Row Level Security is switched on here, in the same transaction that
-- creates each table. With no policies yet, nobody can read or write
-- anything until the next migration adds them.
--
-- This file never drops a table, so it can't delete existing data.
-- =====================================================================

begin;

-- One row per problem. These are the fields of a problem in tracker/index.html.
create table public.problems (
  user_id      uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id           text        not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  num          integer     not null check (num > 0),   -- the #12 shown in the app
  title        text        not null,
  description  text        not null default '',
  root_cause   text        not null default '',
  resolution   text        not null default '',
  status       text        not null default 'Open'
                           check (status in ('Open', 'In Progress', 'Blocked', 'Resolved', 'Closed')),
  priority     text        not null default 'Medium'
                           check (priority in ('Critical', 'High', 'Medium', 'Low')),
  category     text        not null default '',         -- labelled "Class" in the app
  assignee     text        not null default '',
  reporter     text        not null default '',
  tags         text[]      not null default '{}',
  due_date     date,
  due_time     time,
  estimate_min integer     not null default 0 check (estimate_min >= 0),
  pinned       boolean     not null default false,
  archived     boolean     not null default false,
  deleted_at   timestamptz,                             -- set while in the trash
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  resolved_at  timestamptz,
  primary key (user_id, id)
);
-- Not unique on purpose: two devices that are both offline can each create
-- #13. The app renumbers one of them the next time it loads.
create index problems_user_num_idx on public.problems (user_id, num);

-- "position" keeps each list in the order the app shows it.
create table public.checklist_items (
  user_id    uuid    not null default auth.uid() references auth.users (id) on delete cascade,
  problem_id text    not null,
  id         text    not null,
  position   integer not null,
  text       text    not null,
  done       boolean not null default false,
  primary key (user_id, problem_id, id),
  foreign key (user_id, problem_id) references public.problems (user_id, id) on delete cascade
);

create table public.comments (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  problem_id text        not null,
  id         text        not null,
  position   integer     not null,
  text       text        not null,
  author     text        not null default '',
  created_at timestamptz not null default now(),
  edited_at  timestamptz,
  primary key (user_id, problem_id, id),
  foreign key (user_id, problem_id) references public.problems (user_id, id) on delete cascade
);

create table public.history_entries (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  problem_id text        not null,
  id         text        not null,
  position   integer     not null,
  text       text        not null,
  created_at timestamptz not null default now(),
  primary key (user_id, problem_id, id),
  foreign key (user_id, problem_id) references public.problems (user_id, id) on delete cascade
);

create table public.time_entries (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  problem_id text        not null,
  id         text        not null,
  position   integer     not null,
  minutes    integer     not null check (minutes > 0),
  note       text        not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, problem_id, id),
  foreign key (user_id, problem_id) references public.problems (user_id, id) on delete cascade
);

-- data holds the whole file as a data: URL. The app limits files to 500 KB.
create table public.attachments (
  user_id    uuid    not null default auth.uid() references auth.users (id) on delete cascade,
  problem_id text    not null,
  id         text    not null,
  position   integer not null,
  name       text    not null,
  mime_type  text    not null default '',
  size_bytes integer not null default 0,
  data       text    not null check (data like 'data:%'),
  primary key (user_id, problem_id, id),
  foreign key (user_id, problem_id) references public.problems (user_id, id) on delete cascade
);

-- Many-to-many: one problem can link to many others, and be linked from many.
create table public.problem_links (
  user_id    uuid    not null default auth.uid() references auth.users (id) on delete cascade,
  problem_id text    not null,
  target_id  text    not null,
  type       text    not null check (type in ('blocks', 'related', 'duplicate', 'parent')),
  position   integer not null,
  primary key (user_id, problem_id, target_id, type),
  foreign key (user_id, problem_id) references public.problems (user_id, id) on delete cascade,
  foreign key (user_id, target_id)  references public.problems (user_id, id) on delete cascade
);
create index problem_links_target_idx on public.problem_links (user_id, target_id);

create table public.saved_views (
  user_id  uuid    not null default auth.uid() references auth.users (id) on delete cascade,
  id       text    not null,
  position integer not null,
  name     text    not null,
  query    text    not null default '',
  view     text    not null default 'list',
  sort_key text    not null default 'updatedAt',
  sort_dir text    not null default 'desc' check (sort_dir in ('asc', 'desc')),
  group_by text    not null default '',
  filters  jsonb   not null default '{}',
  primary key (user_id, id)
);

-- One row per person.
create table public.user_settings (
  user_id  uuid    primary key default auth.uid() references auth.users (id) on delete cascade,
  next_num integer not null default 1 check (next_num > 0),  -- so deleted numbers aren't reused
  prefs    jsonb   not null default '{}',                    -- name, class colors, feature switches
  revision text    not null default ''                       -- changes on every save, so other devices know to reload
);

alter table public.problems        enable row level security;
alter table public.checklist_items enable row level security;
alter table public.comments        enable row level security;
alter table public.history_entries enable row level security;
alter table public.time_entries    enable row level security;
alter table public.attachments     enable row level security;
alter table public.problem_links   enable row level security;
alter table public.saved_views     enable row level security;
alter table public.user_settings   enable row level security;

commit;
