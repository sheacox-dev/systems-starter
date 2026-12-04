# Code Base Analysis: `app/`

_Snapshot taken 2026-12-01 on branch `lab-04`._

`app/` holds a **Next.js** web app, the "This week" planner, which shows school, work, and
internship items in one week view. It's an early skeleton right now. There's a page with a heading,
plus two small logic files with tests. Supabase (the database and sign-in) hasn't been added yet.

A few terms used below:

- **Browser (client):** the user's web browser. Code here can respond to clicks and typing.
- **Server:** a computer you control. In this project that's Vercel in production and your laptop
  during `npm run dev`. Code here can safely use secrets and the database.
- **Configuration:** files that tell the tools *how* to build, check, or test the app. They aren't
  part of the app the user sees.
- **Build:** the step (`npm run build`) that turns your source files into optimized files ready to
  serve.

---

## 1. Every directory and its purpose

```
app/
├── src/                  Your source code: everything you write by hand
│   ├── app/              Pages and layouts. In Next.js, folders here become URLs
│   └── lib/              Plain logic and data types (no screens), plus their tests
├── node_modules/         Downloaded libraries (Next.js, React, ...). Never edit. Not in git
└── .next/                Output that Next.js generates when you run dev or build. Not in git
```

| Directory | Purpose | Do you edit it? | In git? |
|---|---|---|---|
| `app/` | The project root. Holds the config files and `package.json` | Sometimes (config) | Yes |
| `app/src/` | All hand-written source code. Keeping it apart from config makes it easy to find | Yes | Yes |
| `app/src/app/` | The **App Router**. Each folder is a URL path, and `page.tsx` is what shows at that path. `src/app/page.tsx` is the home page `/` | Yes | Yes |
| `app/src/lib/` | "Library" code: rules and data shapes the pages will use, such as when an item is due and whether it belongs on the school or work side. Has no screens, so it's easy to test | Yes | Yes |
| `app/node_modules/` | Third-party packages installed by `npm install`, as listed in `package.json` | **No** | No (ignored) |
| `app/.next/` | The build cache and compiled output (about 320 generated files). You can delete it safely and it will be rebuilt | **No** | No (ignored) |

> **Why the folder is named `app` twice:** `app/` is your project folder (the course named it).
> `src/app/` is a Next.js convention, the folder where it looks for pages. They're unrelated.

---

## 2. Browser, server, or configuration?

In this version of Next.js, components are **Server Components by default**. They run on the
server, and the browser gets the finished HTML. A file only runs in the browser if its first line
is `"use client"`. **No file in this project has `"use client"` yet,** so nothing interactive runs
in the browser so far.

### Runs on the server (the browser receives the result)

| File | What it does |
|---|---|
| `src/app/layout.tsx` | The outer frame for every page: the `<html>` and `<body>` tags and the browser-tab title "This week". Also loads the global CSS |
| `src/app/page.tsx` | The home page (`/`). Right now it shows only the "This week" heading |

Neither file needs live data yet, so Next.js can render them **ahead of time** during the build
and serve the saved HTML.

### Sent to and used by the browser

| File | What it does |
|---|---|
| `src/app/globals.css` | One line that loads **Tailwind**, a styling tool. Class names like `text-2xl font-bold` in `page.tsx` become real CSS. It's processed at build time, and then the browser applies it |

### Shared logic (runs wherever it's imported)

| File | What it does |
|---|---|
| `src/lib/item.ts` | Defines what an **Item** is (name, type, due date, done, ...). `sideForType()` is the one place that decides whether an item goes on the School or Work side |
| `src/lib/due.ts` | `dueAt()` works out the exact moment an item is due. No time means 11:59 PM (S1-AC10), and an invalid date gives nothing (S3-AC5) |

These files use no browser-only or server-only features, so either side can use them. Right now
**only the tests import them**. No page uses them yet.

### Tests (run only on your computer, never deployed)

| File | What it checks |
|---|---|
| `src/lib/due.test.ts` | Due-time rules, including leap days, daylight-saving days, and damaged data |
| `src/lib/item.test.ts` | Assignments go to School, while shifts and internship tasks go to Work |

`npm test` runs these with **Vitest**, in Node.js on your laptop.

### Configuration

| File | Tells... | ...what |
|---|---|---|
| `package.json` | npm | The project's name, its libraries, and the commands `npm run dev`, `build`, `start`, `lint`, and `test` |
| `package-lock.json` | npm | The exact version of every library (and their libraries), so everyone installs the same thing. Generated, so don't edit by hand |
| `next.config.ts` | Next.js | Build settings. Turns on caching features and wires Tailwind into the CSS step |
| `tsconfig.json` | TypeScript | How strictly to check types, and that `@/` means `src/` (so `@/lib/due` = `src/lib/due.ts`) |
| `vitest.config.mts` | Vitest | Where the tests are (`src/**/*.test.ts`) and the same `@/` shortcut |
| `eslint.config.mjs` | ESLint | Code-style and common-mistake rules for `npm run lint` |
| `.gitignore` | git | What *not* to commit: `node_modules`, `.next`, and **every `.env*` file** (where secrets go) |
| `next-env.d.ts` | TypeScript | Generated by Next.js so TypeScript understands Next types. Ignored by git |
| `tsconfig.tsbuildinfo` | TypeScript | A cache that makes type-checking faster. Generated and ignored by git |

### Documentation (not code)

| File | Purpose |
|---|---|
| `README.md` | The default "getting started" notes from `create-next-app` |
| `AGENTS.md` | Notes that Next.js writes for AI coding tools, warning that this Next.js version differs from older ones |

### The big picture

```
 Your laptop                         Vercel (server)                  User's browser
 ───────────                         ───────────────                  ──────────────
 src/**  +  config ──npm run build──▶ layout.tsx + page.tsx ──HTML──▶ shows the page
 *.test.ts ──npm test──▶ ✔/✘          (lib/*.ts when pages use it) ──CSS──▶ applies styles
                                      (secrets & database later)      ("use client" code later)
```

---

## 3. Lines of code (excluding `node_modules`)

Counts are from `wc -l`, so blank lines are included.

| Group | Files | Lines |
|---|---|---:|
| **App source code** | `layout.tsx` 15, `page.tsx` 7, `globals.css` 1, `due.ts` 34, `item.ts` 22 | **79** |
| **Tests** | `due.test.ts` 63, `item.test.ts` 13 | **76** |
| **Hand-written code total** | | **155** |
| Configuration (hand-edited) | `tsconfig.json` 34, `package.json` 28, `.gitignore` 41, `eslint.config.mjs` 18, `next.config.ts` 17, `vitest.config.mts` 12, `next-env.d.ts` 7 | 157 |
| Documentation | `README.md` 34, `AGENTS.md` 9 | 43 |
| **Everything you'd read or edit** | | **355** |
| Generated lockfile | `package-lock.json` | 7,986 |
| **All files in `app/` except `node_modules` and `.next`** | | **8,341** |

Not counted: `.next/` (about 320 machine-generated build files) and `tsconfig.tsbuildinfo` (a
cache stored on one long line).

**How to read this:** the code that *is* your system is **155 lines**, about half of them tests.
Most of the 8,341 is `package-lock.json`, which npm writes for you. When someone asks "how big is
your codebase?", give the hand-written number. Generated files can make a small project look
huge.

To recount later, run this from `app/`:

```bash
wc -l src/app/* src/lib/*
```
