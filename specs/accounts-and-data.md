# Accounts and saved data: spec

Each person signs in and sees only their own problems, on any device. This replaced saving in the browser,
where clearing the site's data erased everything and nothing followed you to another device.

Data model: [`architecture/tracker-erd.md`](../architecture/tracker-erd.md).
SQL: [`supabase/migrations/`](../supabase/migrations).

## Acceptance criteria

**Signing in**
- **AD-AC1:** IF nobody is signed in THE SYSTEM SHALL show only the sign-in screen.

**Saving and loading**
- **AD-AC2:** WHEN the student reloads, or signs in on another device, THE SYSTEM SHALL show everything they saved, unchanged.
- **AD-AC7:** WHEN two people import the same backup THE SYSTEM SHALL keep a separate copy for each.
- **AD-AC8:** WHEN something changes THE SYSTEM SHALL send only the changed rows. IF that fails THE SYSTEM SHALL say "Not saved yet", keep the change on screen, and send it again.

**Privacy**
- **AD-AC3:** THE SYSTEM SHALL never let one person read, change, or delete another person's rows, or add rows in their name.
- **AD-AC4:** THE SYSTEM SHALL give signed-out visitors no access to any table.
- **AD-AC5:** THE SYSTEM SHALL have Row Level Security turned on for every table.
- **AD-AC6:** THE SYSTEM SHALL contain only the public Supabase key, and refuse to start with a secret one.

## Who can do what

| | Their own rows | Someone else's rows |
|---|---|---|
| Signed in | Read, add, change, delete | Nothing |
| Signed out | Nothing | Nothing |

The database enforces this, not the page. Anyone can copy the public key out of the page and send their own
requests, so hiding something on screen would not protect it.

## When something goes wrong

| What happens | What the student sees |
|---|---|
| No internet while saving | "Not saved yet" with Try again. The app also retries by itself, and warns before the tab is closed |
| The database refuses a change | The reason, and the change stays on screen |
| The sign-in runs out | The sign-in screen. After signing in again, unsaved changes are still there |
| Problems can't be loaded | "Could not load your problems" with Try again. Nothing is saved until loading works |
| The same problem is edited on two devices | Different parts are both kept. If both changed the same part, the last save wins |

## How each one is checked

| Criteria | Checked by |
|---|---|
| AD-AC3, AD-AC4, AD-AC5, AD-AC7 | `tracker-tests/test/access-rules.test.mjs`: runs the real SQL on a real Postgres engine, on every push |
| AD-AC2, AD-AC6, AD-AC8 | `tracker-tests/test/tracker.test.mjs`, on every push |
| AD-AC1, AD-AC2, AD-AC3 | By hand on the real Supabase project, Dec 15, 2026. The first test user imported a backup, and it was still there after a reload. The second test user saw none of it |

The automated tests run the same SQL, but they can't see the settings of the real project. Repeat the
check by hand if those settings change.

## Known limits

- Supabase's built-in email sends only about 2 messages an hour, and only to members of the Supabase
  organization. Test users are created in the dashboard, so they need no email.
- Attachments are stored in the database, with a limit of about 500 KB each.
- A large import is sent in several parts. If it's interrupted, the rest is sent when the connection
  returns, but only while the tab stays open.
