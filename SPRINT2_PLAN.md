# Sprint 2 plan: "This week" app

_Updated Dec 15, 2026, from the files, git history, GitHub, and the live URL. No app code has been changed._

This is a working checklist. It does not replace the graded sprint plan (`sprints/sprint-2-plan.md`),
which has to be in your own words.

**Decided Dec 15:** you are submitting the app from your labs, "This week", in `app/`. The Problem
Tracker work is saved on the `feature/supabase` branch and is not part of this submission.

## Read this first

1. **The sprint is due Wed, Dec 16.** Follow "Order to do it in" below: it puts the required work and the
   riskiest steps first.
2. **Labs 4 to 7 are in `main`.** Pull requests #1 and #2 were merged on Dec 15. Lab 8 is in #3, the last one.
3. **The live URL shows the wrong app.** <https://systems-starter-problem-tracker.vercel.app> serves
   the Lab 2 Problem Tracker.
4. **The app can't run on this computer right now.** The two Supabase values in `app/.env.local` are
   blank, and the app stops with an error without them.

## Summary

| # | Deliverable | Lab | Already produced | Still missing |
|---|---|---|---|---|
| 1 | Architecture diagram | 5 | Two diagrams and two supporting documents | One diagram of the app as built |
| 2 | ERD, database, RLS on every table | 6 | Access rules, sign-in, and saving code; ERD and schema (not in git) | ERD and schema in the repo; proof from the live database |
| 3 | 2 merged PRs, 3 automated tests | 7 | 62 tests that run on every push; 2 merged PRs (#1 and #2) | Nothing (#3 is still to merge, for Lab 8) |
| 4 | AI feature and evaluation of 10+ cases | 8 | Smart quick-add, 16 cases, last run 16/16 | A written explanation; a sign-in check |
| 5 | Updated spec for each feature | 4 to 8 | Spec for the AI feature | Spec for sign-in and saved data; an accurate v1 spec |
| 6 | Deployed at a public URL | | Nothing for this app | Deployment and README link |

RLS (Row Level Security) means database rules that decide which rows each signed-in person can see
or change. A pull request (PR) is a proposal on GitHub to merge one branch into another.

## Each deliverable

### 1. Architecture diagram

**Lab 5 produced** (in `architecture/`):
- `diagram.md`, with two diagrams of the app
- `data-flow.md` and `code-base-analysis.md`

Lab 5's message wall, teardown, and trace are practice work, not part of this system.

**Still missing:** a diagram of what you actually built. These files are from Dec 1, before Labs 6 to 8.
- Diagram 1 shows saving to browser storage. The app saves to Supabase instead.
- Diagram 2 calls Supabase "planned". It's now in the code.
- Neither shows the AI path (browser → `/api/quick-add` on the server → Google Gemini) or GitHub
  Actions running the tests.

**To finish:**
- [ ] Add one "as built" diagram: browser, Vercel, Supabase, Gemini, GitHub Actions, and where each
      key is kept. Keep the old ones under "Earlier versions".
- [ ] Label the other two files as Dec 1 snapshots, or update them.

### 2. ERD, database, and Row Level Security

**Lab 6 produced, in the repo:**
- `architecture/policies.sql`: RLS on all 4 tables (`areas`, `courses`, `tasks`, `events`), each with
  rules for reading, adding, changing, and deleting
- `architecture/migrations/001-add-due-time.sql`
- App code for email-link sign-in, loading, adding, and checking off items
- A reflection saying you tested RLS with a second user

**Lab 6 produced, but not in git** (in the `VS CODE` folder above this repo):
- `architecture/erd.md`, `schema.sql`, and `seed.sql`
- `labs/lab-06/queries.sql`

**Still missing:**
- Those four files in the repo. The README already links to `architecture/erd.md`, so that link is broken.
- An ERD that matches the schema. It has no `due_time` or `created_at`, and it says `RESTRICT` where the
  schema uses `NO ACTION`.
- The five result blocks in `queries.sql`, which are empty.
- A check that the live database is set up as the files say. I can't do that while the keys are blank.

**To finish:**
- [ ] Copy the four files into the repo and correct the ERD. Don't run `schema.sql` again on a database
      you want to keep: it deletes all the data first.
- [ ] Confirm in Supabase that all 4 tables have RLS on.
- [ ] Run the app. Add an item, reload, and check that it's still there. Sign in as a second user and
      check that the first user's items don't appear.
- [ ] Write down the result in `architecture/`, without real email addresses.

### 3. Merged pull requests and automated tests

**Lab 7 produced:**
- Tests for S1-AC7, S1-AC12, and S1-AC16. With Labs 4, 6, and 8, there are now **62 tests, all passing**.
- `.github/workflows/test.yml`, which runs them on every push and pull request. The latest runs on
  `lab-08` pass.
- Pull request **#2** (`ci/tests`), merged Dec 15. **#1** (`lab-05`) was merged the same day.
- Merged pull requests in your partner's repo (`lab07-NH`). Those aren't for this app, so don't rely on
  them.

**Still missing:** nothing. This deliverable is met, and the tests also pass on `main`. Merging #3 brings in
Lab 8; see "Getting your lab work into main" below.

### 4. AI feature and evaluation

**Lab 8 produced:**
- Smart quick-add: paste text, and the form fills in for you to check before saving
- `specs/ai-feature.md`, including what happens when the AI is wrong and a cost estimate
- `specs/ai-eval.csv`, with **16 test cases**, including a trick instruction and off-topic text
- `specs/ai-eval-results.md`, with five recorded runs: 9/10, 12/14, one cut short by a network outage,
  14/14, and 16/16
- `npm run eval`, which reruns the evaluation

**Still missing:**
- The written part. The results file has scores and case numbers, but not what the AI got wrong or why
  the prompt changed.
- `labs/lab-08/reflection.md` still needs to be committed.
- **`/api/quick-add` doesn't check that the caller is signed in.** Once it's public, anyone could call it
  and use up your Gemini quota.

**To finish:**
- [ ] Add a short section: what cases 4 and 12 got wrong, the midnight and noon rule that was added, and
      what is still untested.
- [ ] Require sign-in on `/api/quick-add`, with a test. This is a code change, so it gets its own PR.

### 5. Updated spec for each feature

| Feature | Added in | Spec |
|---|---|---|
| Adding and checking off items | Labs 4 and 6 | `user-stories.md` and `v1-spec.md`, but out of date |
| Sign-in and saved data | Lab 6 | **None** |
| Smart quick-add | Lab 8 | `ai-feature.md`, done |

Labs 5 and 7 added no features that a user would see, so they need no spec.

**Still missing:**
- A spec for sign-in and saved data, your biggest Sprint 2 feature.
- `v1-spec.md` still says "localStorage for v1", "There are no accounts", and "<System name>". S1-AC11 and
  S1-AC12 are also written for browser storage.
- `v1-tasks.md` shows only task 0 as done and says nothing about the database.
- **The app doesn't match the v1 design.** The spec describes a two-sided week, and the app is one list
  with an add form. Not built: the week layout (S1-AC1, AC2, AC9, AC14, AC15, AC17), Busy day and the Due
  soon banner (all of S2), and the numbers 1 to 3 (all of S3).

**To finish:**
- [ ] Write `specs/accounts-and-data.md`: what it does, acceptance criteria, who can see what, and what
      happens when saving fails.
- [ ] Update `v1-spec.md` and the affected stories, with a dated note saying why.
- [ ] Mark each criterion as built or not built.

### 6. Deployed system

**Labs 5 to 8 produced:** nothing live for this app. `next.config.ts` is already set up to send the AI
prompt file along to Vercel.

**Still missing:** the app online, its keys in Vercel, Supabase set to allow the new address, and the
README. The README still has `[your name]`, a blank Context section, and no live link.

**To finish:**
- [ ] Deploy `app/` from `main`, after the merges below.
- [ ] On the live site: sign in, add an item, reload, try quick-add, and sign out.
- [ ] Add the live link to the README.

## Getting your lab work into main

Your lab branches are stacked: each one starts where the one before it ended.

```
main ── lab-05 ── ci/tests ── lab-08
        (PR #1)   (PR #2)     (new PR)
        Labs 4-5  Labs 6-7    Labs 7-8
```

So three pull requests, merged from left to right, bring in everything. #1 and #2 are
merged, and #3 is open.

I rehearsed this in a temporary copy on Dec 15. All three merged without conflicts, the result had
everything on `lab-08`, and all 62 tests passed.

**Two rules**
- Merge in this order: #1, then #2, then the new one.
- Always choose **Create a merge commit**. In the rehearsal, "Squash and merge" caused conflicts in 5
  files at the second pull request. If the button says something else, use the arrow beside it.

**Step 1: merge #1 (Labs 4 and 5)** Done Dec 15.
- [x] Open <https://github.com/sheacox-dev/systems-starter/pull/1> and look through **Files changed**.
- [x] Choose **Create a merge commit**, then confirm. This one shows no test check, because the workflow
      arrives with #2.

**Step 2: merge #2 (Lab 6, and the Lab 7 tests)** Done Dec 15.
- [x] Open <https://github.com/sheacox-dev/systems-starter/pull/2>. GitHub still lists 15
      commits, but only 5 are new after step 1.
- [x] Update the description to mention Supabase and RLS, since the title covers only the tests.
- [x] Check that the tests are green, then merge it the same way. **That makes two merged PRs.**

**Step 3: open and merge a new one (the Lab 7 reflection and Lab 8)**
- [ ] Save the Lab 8 reflection, then commit it to `lab-08` and push.
- [x] Open the pull request: <https://github.com/sheacox-dev/systems-starter/pull/3>
- [ ] Wait for the green check, then merge it the same way.

**Step 4: check the result**
- [ ] On GitHub, `main` should show the files in `app/`, `architecture/`, and `specs/`, and no `tracker/`
      folder.
- [ ] On your computer: `git switch main`, then `git pull`.
- [ ] Keep the old branches until you've submitted.

`main` also has three loose files uploaded on their own: `index-2.html`, `sprint1`, and `sprint1.zip`.
They'll still be there afterwards. Decide whether a grader should see them.

**From then on,** start each change on a new branch from `main` and merge it with its own pull request.

## Order to do it in

**Today, Dec 15: the parts that need your accounts**

| Step | What | Who | Finishes |
|---|---|---|---|
| 1 | Merge #1 and #2 (done), then #3 for `lab-08` | You | 3 (done) |
| 2 | Wake the Supabase project if it's paused, and fill in `app/.env.local` | You | |
| 3 | Run the app, then do the reload and two-user checks | Together | Part of 2 |
| 4 | Deploy `app/` to Vercel, set the Supabase URLs, and test the live site | You, with Claude's help | Part of 6 |

**Next: one PR for the documents**

| Step | What | Who | Finishes |
|---|---|---|---|
| 5 | ERD and SQL files, "as built" diagram, sign-in and data spec, v1 spec updates, AI evaluation write-up | Claude drafts, you review | 1, 2, 4, 5 |
| 6 | README: live link and Context | Together | 6 |

**Then, before you submit**

| Step | What | Who | Finishes |
|---|---|---|---|
| 7 | PR: sign-in check on `/api/quick-add`, and a way for a grader to sign in | Claude, you review | |
| 8 | Sprint plan, sprint review, and Loom video | You | |
| 9 | Open the live link in a private window, then submit in Canvas | You | |

**If you run short of time,** skip step 7, but be ready to sign in yourself for the demo. Don't build the
two-sided week before the deadline. Mark it as not built in the spec instead.

## Decisions for you

1. **Do you build the two-sided week?** The Sprint 2 list doesn't ask for it, but your spec promises it.
   With the sprint due Dec 16, the plan is to say in the spec that it isn't built.
2. **How will a grader sign in?** See the email limit below. You can set up an email service, or create a
   demo account in Supabase. The second needs a small code change to allow passwords.
3. **Keep the unused `courses` and `events` tables?** Keeping them is fine if the ERD says they're for
   later.

## Everything you have to do yourself

I can't do these because they need your accounts, your keys, or your own words.

**Supabase** (dashboard)
- [ ] Open the project. Free projects are paused after about a week of low activity, so it may need
      restoring.
- [ ] Copy the Project URL and the **publishable** key (starts with `sb_publishable_`) into
      `app/.env.local`. Never use the secret key. Don't paste any key into this chat.
- [ ] Confirm that RLS is on for `areas`, `courses`, `tasks`, and `events`. If the `due_time` column is
      missing from `tasks`, run `migrations/001-add-due-time.sql`.
- [ ] After deploying, go to Authentication > URL Configuration. Set the Site URL to your live
      address, and keep `http://localhost:3000` in Redirect URLs. Otherwise the links in sign-in emails
      go to the wrong place.
- [ ] Sort out sign-in emails. Supabase's built-in email sends **only to members of your Supabase
      organization, and only 2 an hour**. A grader or classmate can't sign in until you add an email
      service (custom SMTP) or a demo account. Sign in ahead of any demo.
- [ ] Make sure two test users exist for the RLS check. Use made-up names.

**Vercel** (dashboard)
- [ ] Import `sheacox-dev/systems-starter` as a project with **Root Directory** set to `app`. A new
      project leaves the old Problem Tracker site alone.
      (Vercel is already connected to this repo, with one project for the Lab 2 tracker and one for
      `specs/`. Neither one serves `app/`.)
- [ ] Add four environment variables: `NEXT_PUBLIC_SUPABASE_URL`,
      `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, and `GEMINI_MODEL`. Don't put
      `NEXT_PUBLIC_` in front of the Gemini ones, or the key becomes public.
- [ ] Open the live address in a private window to check that it doesn't ask for a Vercel login.

**Google AI Studio**
- [ ] Check that your Gemini key still works, and look at its usage limits before sharing the site.

**GitHub**
- [ ] Review and merge pull request #3, using **Create a merge commit** (steps above).
- [ ] Don't open or merge a pull request from `feature/supabase`.
- [ ] Optional: protect `main` so the tests must pass before merging. It isn't protected now.

**In your own words** (I shouldn't write these)
- [ ] `sprints/sprint-2-plan.md`: run `/sprint-plan`.
- [ ] `sprints/sprint-2-review.md`: run `/sprint-review` at the end.
- [ ] README: your name, your user, their problem, and whether you worked alone.
- [ ] The Lab 8 reflection: finish it and save it.
- [ ] `design/usability-test-1.md`, which is still blank, if you ran that test.
- [ ] The five result blocks in `queries.sql`, pasted from Supabase.

**Course**
- [ ] Check what time it's due on Dec 16, and when you give the demo.
- [ ] Submit the links and your Loom video in Canvas.
