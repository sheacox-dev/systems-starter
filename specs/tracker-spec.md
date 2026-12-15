# Problem Tracker: spec

One place for a student to keep track of assignments, problems, and tasks, see what's due, and work on
them until they're done. The code is `tracker/index.html`.

Related specs: [accounts and saved data](accounts-and-data.md) and the AI feature,
[duplicate check](duplicate-check.md).

## Who it's for

The college student in Problem B of [`discovery/requirements.md`](../discovery/requirements.md).

| Requirement | How the tracker addresses it |
|---|---|
| FR-B1: everything in one place | Any assignment, shift, or task can be added as a problem, with a class or category |
| FR-B2: show when deadlines overlap | Partly. The calendar and This week views show what's due on the same day, but nothing points out a clash |
| FR-B3: help choose what to do first | Priorities, sorting, and pinning |
| FR-B4: make upcoming work noticeable | Overdue and due-today labels, and the This week view |
| FR-B5: keep the daily list short | Not addressed. There is no limit on how much can be added |

The tracker doesn't import from Canvas or Google Calendar, so it still relies on the student to add
things (NFR-B1).

## Stories and acceptance criteria

**PT-S1.** As a student, I want to add and update my work in one place, so that nothing is spread across apps.

- **PT-AC1:** WHEN the student saves a new problem with a title THE SYSTEM SHALL give it the next number and show it.
- **PT-AC2:** WHEN the student edits, completes, or deletes a problem THE SYSTEM SHALL offer Undo.

**PT-S2.** As a student, I want to see what's due and what's late, so that I don't forget an assignment.

- **PT-AC3:** IF an unfinished problem's due date and time have passed THE SYSTEM SHALL show it as overdue. Without a time, it counts as due at the end of that day.
- **PT-AC4:** THE SYSTEM SHALL offer dashboard, this week, list, board, and calendar views of the same problems.
- **PT-AC5:** ON a phone-sized screen THE SYSTEM SHALL fit without sideways scrolling.

**PT-S3.** As a student, I want to bring in and take out my data safely, so that I'm never locked in.

- **PT-AC6:** WHEN the student imports a JSON backup, including an older one, THE SYSTEM SHALL load every problem, and replace damaged values with safe defaults.
- **PT-AC7:** THE SYSTEM SHALL never include the Claude key or the sign-in session in a JSON backup.
- **PT-AC8:** THE SYSTEM SHALL show typed text as text, and never run it as code.

## How each one is checked

| Criteria | Checked by |
|---|---|
| PT-AC3, PT-AC6, PT-AC7, PT-AC8 | Automated tests in `tracker-tests/test/tracker.test.mjs`, on every push |
| PT-AC1, PT-AC2, PT-AC4, PT-AC5 | By hand in the browser. Not covered by an automated test |

## Design decisions

- **One HTML file, with no framework.** It's simple to host and to open. The cost is one long file.
- **"Class" is stored as `category`,** so backups made before the rename still load.
- **Deleted problems go to the trash for 30 days** before they're removed.

## Not included

Sharing problems with other people, reminders or notifications, and importing from Canvas or a calendar.
