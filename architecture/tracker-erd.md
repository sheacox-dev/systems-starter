# Entity-relationship diagram: Problem Tracker

The database behind `tracker/index.html`. The SQL is in `supabase/migrations/`, and that SQL is the
source of truth. This is separate from the `areas`, `courses`, `tasks`, and `events` tables used by
the "This week" app in `app/`.

PK = primary key (identifies a row). FK = foreign key (points at a row in another table).

```mermaid
erDiagram
    AUTH_USERS ||--o{ PROBLEMS : owns
    AUTH_USERS ||--o{ SAVED_VIEWS : owns
    AUTH_USERS ||--o| USER_SETTINGS : has
    PROBLEMS ||--o{ CHECKLIST_ITEMS : contains
    PROBLEMS ||--o{ COMMENTS : has
    PROBLEMS ||--o{ HISTORY_ENTRIES : logs
    PROBLEMS ||--o{ TIME_ENTRIES : tracks
    PROBLEMS ||--o{ ATTACHMENTS : stores
    PROBLEMS ||--o{ PROBLEM_LINKS : "links from"
    PROBLEMS ||--o{ PROBLEM_LINKS : "links to"

    AUTH_USERS {
        uuid id PK "managed by Supabase Auth"
        text email
    }
    PROBLEMS {
        uuid user_id PK, FK
        text id PK
        integer num "the number shown as #12"
        text title
        text description
        text root_cause
        text resolution
        text status "Open, In Progress, Blocked, Resolved, Closed"
        text priority "Critical, High, Medium, Low"
        text category "shown as Class"
        text assignee
        text reporter
        text_array tags
        date due_date "optional"
        time due_time "optional"
        integer estimate_min
        boolean pinned
        boolean archived
        timestamptz deleted_at "set while in the trash"
        timestamptz created_at
        timestamptz updated_at
        timestamptz resolved_at "optional"
    }
    CHECKLIST_ITEMS {
        uuid user_id PK, FK
        text problem_id PK, FK
        text id PK
        integer position
        text text
        boolean done
    }
    COMMENTS {
        uuid user_id PK, FK
        text problem_id PK, FK
        text id PK
        integer position
        text text
        text author
        timestamptz created_at
        timestamptz edited_at "optional"
    }
    HISTORY_ENTRIES {
        uuid user_id PK, FK
        text problem_id PK, FK
        text id PK
        integer position
        text text
        timestamptz created_at
    }
    TIME_ENTRIES {
        uuid user_id PK, FK
        text problem_id PK, FK
        text id PK
        integer position
        integer minutes
        text note
        timestamptz created_at
    }
    ATTACHMENTS {
        uuid user_id PK, FK
        text problem_id PK, FK
        text id PK
        integer position
        text name
        text mime_type
        integer size_bytes
        text data "the file itself, as a data URL"
    }
    PROBLEM_LINKS {
        uuid user_id PK, FK
        text problem_id PK, FK
        text target_id PK, FK
        text type PK "blocks, related, duplicate, parent"
        integer position
    }
    SAVED_VIEWS {
        uuid user_id PK, FK
        text id PK
        integer position
        text name
        text query
        text view
        text sort_key
        text sort_dir
        text group_by
        jsonb filters
    }
    USER_SETTINGS {
        uuid user_id PK, FK
        integer next_num "next problem number"
        jsonb prefs "name, class colors, feature switches"
        text revision "changes on every save"
    }
```

Every table's `user_id` points to `auth.users`. To keep the diagram readable, the lines from
`AUTH_USERS` to the tables under `PROBLEMS` are left out.

## Design decisions

**Checklist items, comments, and history are separate tables, not JSON columns.** So are time entries,
attachments, and links.

- *Less overwriting.* Ticking a checklist item changes one row. With JSON, it would rewrite the whole
  list, so two devices editing the same problem could erase each other's work.
- *The database can check them.* For example, a comment must belong to a real problem, and a link can't
  point to a problem that doesn't exist.
- *They can be queried directly.* "How many comments this week?" is one simple query.
- *The cost:* saving and loading touch more tables, and a save isn't all-or-nothing. The app handles
  this by retrying until every change is confirmed.

**Three things do stay together in one column.** `tags` is a list of short words with no data of their
own. `saved_views.filters` and `user_settings.prefs` are settings that are always read and written whole.

**Every primary key starts with `user_id`.** Problem ids travel inside JSON backups. If two people import
the same backup, their rows don't clash. It also means a comment can't be attached to someone else's
problem.

**`num` is not unique in the database.** Two devices could each create #13 before syncing. The app
renumbers one of them the next time it loads.

## Who can see what

Row Level Security is on for all nine tables. Each has four policies (read, add, change, delete) that
allow only rows where `user_id = auth.uid()`. Visitors who aren't signed in have no access at all.
