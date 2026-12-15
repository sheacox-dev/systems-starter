# [your name]: Systems Analysis and Design project

## Context

*Fill this in during Lab 3 and keep it current. Sprint reviews are read against it. Note what
changed and why when you revise it.*

- **My user:** My user is an overwhelmed student who is having trouble keeping up with work, school, and social activities.
- **Their problem:** What goes wrong for them is being late. Their assignments are late, they are late for work, and they are just overwhelmed with life and how to work through this.
- **The system:** Organizes all assignments, tasks, and shifts, while being easy to determine what needs to happen first.
- **Working alone or in a pair:** I worked alone.
- **What changed, and why:** "This week" did not have enough detail as I wanted, so I switched to Problem Tracker, which included all the detail I needed to have.

## Where the work lives

| What | Link |
|---|---|
| Live app | <https://systems-starter-problem-tracker.vercel.app> |
| Requirements | [discovery/requirements.md](discovery/requirements.md) |
| Spec | [specs/tracker-spec.md](specs/tracker-spec.md) |
| Accounts and saved data spec | [specs/accounts-and-data.md](specs/accounts-and-data.md) |
| AI feature spec | [specs/duplicate-check.md](specs/duplicate-check.md) |
| AI feature eval | [specs/duplicate-check-eval-results.md](specs/duplicate-check-eval-results.md) |
| Architecture diagram | [architecture/tracker-diagram.md](architecture/tracker-diagram.md) |
| Data model | [architecture/tracker-erd.md](architecture/tracker-erd.md) |

The system is the **Problem Tracker** in `tracker/`. The "This week" app in `app/`, along with
`specs/v1-spec.md`, `specs/ai-feature.md`, and `architecture/diagram.md`, is from Labs 4 to 8.

## Folders

| Folder | What goes in it |
|---|---|
| `labs/` | One folder per lab: `lab-01/` to `lab-08/` |
| `sprints/` | Sprint plans and reviews, written by `/sprint-plan` and `/sprint-review` |
| `discovery/` | Interview notes (names removed) and `requirements.md` |
| `design/` | Flows, mockups, design decisions, usability test notes |
| `tracker/` | The code for the system: one HTML file |
| `tracker-tests/` | Its automated tests (`npm test`) and AI evaluation (`npm run eval`) |
| `supabase/` | Its database tables and access rules, as SQL |
| `specs/` | User stories, feature specs, task lists, AI evals |
| `architecture/` | Architecture diagrams, ERD, SQL schema and policies |
| `app/` | The "This week" app from Labs 4 to 8 |
| `peer-review/` | Your peer code review of a classmate's system |
