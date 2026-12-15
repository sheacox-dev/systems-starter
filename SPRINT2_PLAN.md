# Sprint 2 plan: Problem Tracker

_Updated Dec 15, 2026. The sprint is due Wed, Dec 16._

This is a working checklist. It does not replace the graded sprint plan (`sprints/sprint-2-plan.md`),
which has to be in your own words.

You are submitting the Problem Tracker (`tracker/`). "This week" (`app/`) stays in the repo as lab work.

## Where each deliverable stands

| # | Deliverable | Done | Still missing |
|---|---|---|---|
| 1 | Architecture diagram | `architecture/tracker-diagram.md` | Your review |
| 2 | ERD, database, RLS on every table | `architecture/tracker-erd.md`, `supabase/migrations/`, run in the real project and checked with two users | Nothing |
| 3 | 2 merged PRs, 3 tests on every push | 2 merged PRs; 28 tracker tests in the workflow | Nothing |
| 4 | AI feature with 10+ test cases | Duplicate check, its spec, 16 cases, and a script | A real run with your key |
| 5 | Updated spec for each feature | `tracker-spec.md`, `accounts-and-data.md`, `duplicate-check.md` in `specs/` | Your review |
| 6 | Public URL in the README | The link is in the README | Pointing Vercel at `tracker/`: the link shows the old Lab 2 version until then |

RLS (Row Level Security) means database rules that decide which rows each signed-in person can see.

## What you still have to do

- [ ] Put your Anthropic key in `app/.env.local`, after `ANTHROPIC_API_KEY=`. Then run the evaluation:
      `cd tracker-tests`, then `npm run eval`. Commit the results file.
- [ ] Finish the Lab 8 reflection.
- [ ] Merge PR #3, then the tracker PR, using **Create a merge commit**.
- [ ] Vercel: in `systems-starter-problem-tracker`, change Root Directory from
      `labs/lab-02/problem-tracker` to `tracker`, then redeploy from `main`.
- [ ] Supabase: set the Site URL to the live address (Authentication > URL Configuration).
- [ ] Test the live site: sign in, add a problem, and reload.
- [ ] In your own words: README Context, sprint plan, sprint review.
- [ ] Ask your instructor whether switching systems is OK, since the Lab 4 to 8 specs describe "This week".
- [ ] Loom video, and the Canvas submission.
