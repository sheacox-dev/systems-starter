# Architecture Diagrams: "This week" app

_Based on [`code-base-analysis.md`](code-base-analysis.md) and [`data-flow.md`](data-flow.md),
2026-12-01, branch `lab-04`._

To see the diagrams, open this file on GitHub or use VS Code's Markdown preview (`Cmd+Shift+V`).
VS Code may need a Mermaid preview extension, such as "Markdown Preview Mermaid Support".

**How to read them**

- **Solid arrow:** exists in the code today.
- **Dashed arrow:** planned but not built yet. The label gives the task number from
  `specs/v1-tasks.md`.
- **Cylinder:** a place where data is stored.
- Numbers on arrows give the order things happen in. A **request** asks for something, and a
  **response** answers it.

---

## Diagram 1: v1 (today and the localStorage plan)

```mermaid
flowchart LR
    subgraph Laptop["💻 Your laptop"]
        Src["app/src/<br/>layout.tsx · page.tsx<br/>lib/due.ts · lib/item.ts"]
        Tests["npm test<br/>Vitest runs *.test.ts"]
    end

    subgraph GH["☁️ GitHub (external service)"]
        Repo["sheacox-dev/systems-starter<br/>your code, no user data"]
    end

    subgraph VC["☁️ Vercel (external service) · not deployed yet, task 18"]
        Build["npm run build<br/>prerenders /"]
        Server["Next.js server<br/>RootLayout + Home<br/>no data, no secrets"]
        Static[("Saved HTML + CSS<br/>from .next/")]
    end

    subgraph BR["🌐 User's browser · one device"]
        Page["Week page<br/>'use client' code from task 3<br/>Item · sideForType · dueAt"]
        LS[("localStorage<br/>list of Items as JSON<br/>task 7")]
    end

    Src --> Tests
    Src -->|"git push"| Repo
    Repo -.->|"deploy on push (task 18)"| Build
    Build --> Static
    Static --- Server

    Page -->|"1 · request: GET /"| Server
    Server -->|"2 · response: HTML"| Page
    Page -->|"3 · request: GET CSS file"| Server
    Server -->|"4 · response: Tailwind CSS"| Page
    Page -.->|"5 · on load: getItem + JSON.parse (task 7)"| LS
    LS -.->|"6 · saved Items, or empty week if missing/unreadable"| Page
    Page -.->|"7 · on Save or checkbox: setItem (tasks 7, 8)"| LS
    LS -.->|"8 · success, or error: 'Couldn't save. Try again.'"| Page
```

**What to notice**

- **Steps 1 to 4 are the only network trips.** They fetch the *app* (HTML and CSS), not the
  student's data.
- **Steps 5 to 8 never leave the browser.** Saving an item doesn't send anything over the
  network, so the server never sees the Items.
- **The server holds no data and no secrets.** It only serves the page that was built ahead of
  time.
- **GitHub holds your code, not user data.**
- **Weak point:** `localStorage` exists only in that one browser on that one device. If the user
  clears it, switches device, or uses a private window, all their Items are gone
  (`data-flow.md`, section 3).

---

## Diagram 2: after Lab 6 adds Supabase (planned)

Supabase is an external service that provides a **Postgres database** (a server-side database
made of tables) and **Auth** (sign-in). In this sketch the browser talks to Supabase directly,
using the `@supabase/supabase-js` library and a public key. **Row Level Security (RLS)** keeps each
student's data private. RLS is a set of database rules that let each signed-in user see only their
own rows, and the rules will live in `architecture/policies.sql`.

```mermaid
flowchart LR
    subgraph Laptop["💻 Your laptop"]
        Src["app/src/<br/>+ Supabase client setup"]
        Env[".env.local (git-ignored)<br/>Supabase URL + public key"]
    end

    subgraph GH["☁️ GitHub"]
        Repo["systems-starter<br/>code + schema.sql + policies.sql<br/>never .env.local"]
    end

    subgraph VC["☁️ Vercel"]
        Server["Next.js server<br/>serves the page"]
        VEnv["Environment variables<br/>same keys, set in Vercel dashboard"]
    end

    subgraph BR["🌐 User's browser · any device"]
        Page["Week page<br/>'use client' code<br/>supabase-js client"]
        Sess[("Sign-in session only<br/>no Items stored here")]
    end

    subgraph SB["☁️ Supabase (external service)"]
        Auth["Auth<br/>sign-in, who is this?"]
        API["Data API<br/>checks RLS policies"]
        DB[("Postgres database<br/>items table<br/>one row per Item + user_id")]
    end

    Src -->|"git push"| Repo
    Repo -->|"deploy on push"| Server
    Env -. "copied by hand, not via git" .-> VEnv
    VEnv --- Server

    Page -->|"1 · request: GET /"| Server
    Server -->|"2 · response: HTML + CSS + JS"| Page
    Page -->|"3 · request: sign in"| Auth
    Auth -->|"4 · response: session token"| Page
    Page --- Sess
    Page -->|"5 · request: select items (with token)"| API
    API -->|"6 · SQL, only this user's rows"| DB
    DB -->|"7 · rows"| API
    API -->|"8 · response: Items as JSON"| Page
    Page -->|"9 · request: insert / update item (with token)"| API
    API -->|"10 · response: saved row, or error"| Page
```

**What changes from v1**

| | v1 (localStorage) | After Lab 6 (Supabase) |
|---|---|---|
| Where Items live | One browser on one device | Postgres database in Supabase's cloud |
| Saving an item | Stays in the browser, no network | Request to Supabase over HTTPS, then a response (steps 9 and 10) |
| Who can see the data | Anyone using that browser | Only the signed-in owner, enforced by RLS policies |
| Clearing the browser | **Loses every Item** | Only signs the user out. Sign in again and everything is back |
| Phone and laptop | Separate, unsynced lists | The same list on both |
| Secrets/keys | None | Supabase URL and key in `app/.env.local` and in Vercel settings, never in git |
| Item fields | 8 fields from `item.ts` | The same, plus a `user_id` saying whose row it is |
| New ways to fail | Storage full or blocked | Offline, Supabase down, signed out (S1-AC12's "Couldn't save" still applies) |

**Design choice to make in Lab 6:** this diagram sends data requests **straight from the browser
to Supabase**. That's simpler, and RLS keeps it safe. The other option sends them **through the
Next.js server** (Server Actions or route handlers) and on to Supabase. That adds server code
between the browser and the database, which is a good place for extra checks, but it's more to
build. Pick the one that matches the Lab 6 instructions, and then update this diagram so it
matches what you built.
