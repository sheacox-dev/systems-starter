# Architecture diagram: Problem Tracker

The system as built, Dec 15, 2026. Solid arrows happen while someone uses the app. Dashed arrows happen when
the code changes.

```mermaid
flowchart LR
    subgraph Browser["Student's browser"]
        App["tracker/index.html<br/>screens, forms, saving"]
        Local[("Browser storage<br/>sign-in session, display settings,<br/>Claude key")]
    end

    subgraph Supabase["Supabase"]
        Auth["Auth<br/>email and password"]
        API["Data API"]
        RLS{"Row Level Security<br/>user_id = auth.uid()"}
        DB[("Postgres<br/>9 tables")]
    end

    Claude["Anthropic API<br/>Claude Sonnet 5.5"]

    subgraph Delivery["Getting changes live"]
        Repo["GitHub<br/>pull request, then main"]
        CI["GitHub Actions<br/>automated tests"]
        Vercel["Vercel<br/>serves the tracker/ folder"]
    end

    Vercel -->|"1. page"| App
    App -->|"2. sign in"| Auth
    Auth -->|"3. session"| App
    App <-->|"4. load and save,<br/>public key + session"| API
    API --> RLS
    RLS -->|"own rows only"| DB
    App -->|"5. new problem and active titles,<br/>student's own key"| Claude
    Claude -->|"6. likely duplicates"| App
    App <--> Local

    Repo -.->|"every push"| CI
    Repo -.->|"merge to main"| Vercel
```

## What each part does

| Part | Job |
|---|---|
| `tracker/index.html` | The whole app. It keeps the student's problems in memory and sends changes in the background |
| Supabase Auth | Checks the password and says who is signed in |
| Row Level Security | Lets each person reach only their own rows. See the [ERD](tracker-erd.md) |
| Anthropic API | Finds likely duplicates, and answers questions about a problem |
| GitHub Actions | Runs the tests on every push and pull request |
| Vercel | Hosts the page. There is no server code of our own |

## Where each key is kept

| Key | Where | Who can see it |
|---|---|---|
| Supabase publishable key | In the page | Everyone. That's expected: the database rules are what protect the data |
| Sign-in session | The student's browser | That browser |
| Claude key for the app | The student's browser | That browser. It's sent only to Anthropic |
| Claude key for the evaluation | `app/.env.local` on the developer's computer | Nobody else. Git ignores the file |
| Supabase secret key | Not used anywhere | |

## Trade-off: no server of our own

The page talks straight to Supabase and Anthropic. That keeps the system small, and there is no server to run
or pay for. The cost is that each student needs their own Claude key, and a shared key could never be put in
the page, because everyone could read it. To offer the AI feature without a key, the next step would be a small
server function that holds one key and checks who is signed in.
