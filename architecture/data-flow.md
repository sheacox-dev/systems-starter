# Data Flow: "This week" app

_Traced 2026-12-01 on branch `lab-04`, from the code in `app/src/`. Tasks 1 and 2 of
`specs/v1-tasks.md` are built. Tasks 3 to 26 are not._

**Short version:** loading the app works today. **The main action (adding an item) isn't built
yet, and the app saves no data anywhere.** Section 2 traces the flow the spec *plans*, and marks
clearly what exists and what doesn't.

Terms used below:

- **Request / response:** the browser asks a server for something (a request), and the server
  answers (a response).
- **Render:** turn React components into HTML.
- **Prerender:** render ahead of time, during `npm run build`, and save the HTML to serve later.
- **localStorage:** a small storage area inside the browser, separate for each website. It holds
  only text, it lives on that one device and browser, and it stays after a reload.
- **State:** data the page holds in memory while it's open. It's gone on reload.

---

## 1. When a user first loads the app (built ✅)

The user visits `/`, the home page.

| # | Where | What happens | Code |
|---|---|---|---|
| 0 | Your laptop, **at build time** | `npm run build` renders the home page once and saves the HTML. It can do this because the page doesn't depend on who's asking or on any data. (Confirmed: `.next/prerender-manifest.json` lists `/`) | `next.config.ts` (build settings) |
| 1 | Browser | The user types the URL. The browser sends `GET /` to the server (Vercel once deployed, or `localhost:3000` during `npm run dev`) | none |
| 2 | Server | Next.js matches `/` to `src/app/page.tsx`. Every page is wrapped by `src/app/layout.tsx` | Next.js routing (the file location *is* the route) |
| 3 | Server | `RootLayout({ children })` returns `<html lang="en"><body>…</body></html>`, and `children` is the output of `Home()`. The exported `metadata` object becomes `<title>This week</title>` and the description tag | `layout.tsx`: `RootLayout`, `metadata`<br>`page.tsx`: `Home` |
| 4 | Server → Browser | Because of step 0, the server sends back the **saved HTML** without running `Home()` again. In `npm run dev`, it renders fresh on each request instead, so your edits show up | none |
| 5 | Browser | The browser reads the HTML and sees a link to a stylesheet, so it requests the CSS. That CSS was built from `globals.css` (`@import "tailwindcss"`) by the Tailwind loader set up in `next.config.ts` | `globals.css` |
| 6 | Browser | The browser draws the page: a bold "This week" heading in a centered column (`mx-auto max-w-5xl px-4 py-6`) | none |
| 7 | Browser | Next.js's own small JavaScript runtime loads (for things like moving between pages). **None of your code runs in the browser**, because no file has `"use client"` | none |

**Not used during load:** `src/lib/due.ts` (`dueAt`) and `src/lib/item.ts` (`sideForType`).
Only the tests call them right now.

**What's about to change (task 3):** the plan says to build the week *in the browser*, so "today"
comes from the student's device clock and not from the server's. A prerendered page would show the
day it was built, which would be wrong by tomorrow. So the week view will become a client
component (`"use client"`) that runs after step 7.

---

## 2. The main action: adding an item (not built ❌)

The spec's main action is: **click "+ Add" on one side of a day, type a name, and save**
(S1-AC1 to S1-AC3). Today there's no button, no form, and no save code, so a user can't take
this action yet.

The plan below comes from `specs/v1-spec.md` (Data section) and `specs/v1-tasks.md`.
**Only the rows marked ✅ exist.** For the rest, the file and function names don't exist yet. The
task number says which task creates each one.

```
 click "+ Add"        type + Save         check + build Item       save               show it
 ─────────────▶ form ─────────────▶ validate ───────────▶ items list ───▶ localStorage ───▶ week view
  (task 4/5)        (task 4/5)     (task 6)  sideForType ✅  (state)     (task 7)        (task 4/5)
                                              dueAt ✅
                     ◀── error: form stays open (S1-AC4, S1-AC5, S1-AC12) ──┘
```

| # | Where | What will happen | Code | Status |
|---|---|---|---|---|
| 1 | Browser | The student clicks "+ Add" on the School side of, say, Wed Dec 2 | Week view component (`"use client"`) | ❌ Task 3/4 |
| 2 | Browser | A form opens inside that day. On the School side, the type is already *Assignment* and the date is already `2026-12-02`, so neither is asked for (S1-AC1). On the Work side, it asks Work shift or Internship (S1-AC2) | Add form component | ❌ Task 4/5 |
| 3 | Browser | The student types "Econ problem set", optionally a time like `17:00` (S1-AC10), and clicks Save. What they type lives only in the form's **state**, so nothing is saved yet | Add form | ❌ Task 4, 9 |
| 4 | Browser | **Validation.** Empty name → show "Give it a name, like 'Econ problem set'" and stop (S1-AC4). Work side with no type → show "Choose Work shift or Internship" and stop (S1-AC5). Name is checked first (decision P2) | Add form | ❌ Task 6 |
| 5 | Browser | **Build the Item object**, shaped like the `Item` type. `side` comes from `sideForType(type)`, the only place that decides it (decision P1). `id` and `createdAt` are generated. `done` starts `false` | `item.ts`: `Item`, `sideForType` | ✅ type and function exist. ❌ The code that builds an Item is in task 4 |
| 6 | Browser | Add the new Item to the list of items held in state | Week view | ❌ Task 4 |
| 7 | Browser | **Save.** Turn the whole list into text (`JSON.stringify`) and write it with `localStorage.setItem(...)`. If that throws, for example because storage is full, keep the form open and show "Couldn't save. Try again." (S1-AC12) | A load/save module in `src/lib/` | ❌ Task 7, 21 |
| 8 | Browser | **Show it.** React re-renders the week, and the item appears on the School side of Dec 2, labeled "Assignment" (S1-AC3) | Week view | ❌ Task 4 |
| 9 | Browser | **Work out the derived labels.** `dueAt(item.dueDate, item.dueTime)` gives the exact due moment (11:59 PM if no time), which then drives Busy day, Due soon/Overdue, and the numbers 1 to 3. These aren't stored; they're recalculated each time (spec, "Not stored") | `due.ts`: `dueAt` | ✅ `dueAt` exists and is tested. ❌ The features that use it are tasks 11 to 15 |

**"…and back":** there's no round trip to a server. Every step, the save included, happens inside
the browser. Nothing is sent over the network. That's the spec's choice, "localStorage for v1.
Reason: nothing needs a sign-in or a server."

**Reload (S1-AC7, S1-AC11), planned for task 7:** when the page opens, read the saved text with
`localStorage.getItem(...)` and turn it back into a list (`JSON.parse`). If it's missing or
unreadable, open an empty week without crashing and keep no copy (decision P3).

> **Compare with Lab 5's message wall** (`labs/lab-05/message-wall/`): there, Save sends
> `POST /messages` over the network to `server.js`, which writes to a database (`db.js`), and the
> browser then sends `GET /messages` to reload. That's a real browser → server → database → back
> trip. This app skips the server and database entirely, which is simpler, but the data lives only
> on one device (see section 3).

---

## 3. Where data is stored, and what clearing the browser would lose

### Today

| Data | Stored where | Survives reload? | Lost if browser data is cleared? |
|---|---|---|---|
| Items | **Nowhere.** Nothing creates or saves them yet | N/A | Nothing to lose |
| Page HTML and CSS | The server (prerendered in `.next/`), plus the browser's cache | Yes | Only the cached copy, which is downloaded again on the next visit |

**If a user cleared their browser today, they would lose nothing.** The app has no user data yet.
No `localStorage`, cookies, database, or Supabase code exists in `app/src/`. (Checked by
searching for `localStorage`, `fetch(`, and `supabase`; none were found.)

### Once task 7 is built (the v1 plan)

| Data | Stored where | Lost if browser data is cleared? |
|---|---|---|
| **The list of Items** (`id`, `name`, `side`, `type`, `dueDate`, `dueTime`, `done`, `createdAt`) | `localStorage`, as one block of JSON text, on that device and browser only | **Yes, all of it, permanently.** Every assignment, shift, internship task, and done checkmark. There's no server copy and no backup (spec: "no accounts") |
| Which week is showing, what's typed in an open form, error messages | Page state (memory) | Already gone on any reload |
| Busy day, Due soon, Overdue, numbers 1 to 3, "Nothing urgent" | Not stored. Recalculated from the Items and the device clock | Nothing to lose, but they'd all disappear because the Items they come from are gone |

**Other ways the same loss happens with localStorage:**

- Opening the app in a **private/incognito window**. Storage there is thrown away when the window
  closes.
- Using a **different browser or device**, such as phone vs laptop. Each one has its own separate,
  empty storage. Nothing syncs (sync is "Out of scope for v1").
- The browser itself clearing site data, for example after a long time without visits or when the
  disk is low.

After any of these, the user sees the empty week, "Nothing here yet. Add your first assignment or
shift." (S1-AC8), with **no message saying data was lost**. The spec already lists this as an open
question: *Gap 4: a new student and one whose data was lost both see the same empty week. Should
they?*

**What would fix it later:** saving Items to a database on a server, such as Supabase (the course
stack in `CLAUDE.md`), with sign-in so each student gets their own data back on any device. That's
when the flow in section 2 would gain a real network round trip, like the message wall's.
