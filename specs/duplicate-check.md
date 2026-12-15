# AI feature: duplicate check

When the student creates a problem, Claude compares it with their active ones and points out any that are
probably the same thing.

**What goes in:** the new problem's title and description, and the number and title of each active problem.
Finished, archived, and deleted problems are left out.

**What comes out:** a list of problem numbers, most likely first. An empty list means no duplicates.

**What the student does with it:** they choose to open an existing problem, create the new one anyway, or keep
editing. Claude never creates, changes, or deletes anything.

**Why AI:** matching words would miss "Can't get online at school" when "Laptop won't connect to campus wifi"
already exists. It would also flag "Econ problem set 5" as a copy of "Econ problem set 4".

## Acceptance criteria

- **DC-AC1:** WHEN Claude finds likely duplicates THE SYSTEM SHALL show them before creating the problem, most likely first.
- **DC-AC2:** THE SYSTEM SHALL suggest at most 3.
- **DC-AC3:** THE SYSTEM SHALL ignore numbers that don't exist, and problems that are finished, archived, or deleted.
- **DC-AC4:** IF the check fails or takes over 20 seconds THE SYSTEM SHALL create the problem as normal.
- **DC-AC5:** IF there is no Claude key, or the check is turned off, THE SYSTEM SHALL send nothing.
- **DC-AC6:** THE SYSTEM SHALL send only the fields listed above.

Automated tests cover these on every push, with a pretend Claude, in `tracker-tests/test/duplicate-check.test.mjs`.
Two parts are checked by hand: the dialog itself and the 20-second limit.

## When Claude is wrong

| Mistake | Effect | What limits it |
|---|---|---|
| Misses a duplicate | The student ends up with two copies | They can delete one. It's no worse than having no check |
| Suggests one that isn't a duplicate | One extra click | "Create anyway" is always there |
| Follows an instruction hidden in a title | A wrong suggestion at most | Claude can only return numbers, and the app ignores any that don't exist |

## Evaluation

The tests above check the app's code. The evaluation checks Claude's answers.

- **Cases:** 16, in [`tracker-tests/eval/cases.json`](../tracker-tests/eval/cases.json). Seven have duplicates, and nine don't.
  They cover rewording, typos, another language, similar but different work, two duplicates at once, a vague
  title, and trick instructions.
- **Passing:** the app suggests exactly the expected problems. Missing one or adding one is a fail.
- **Baseline:** always answering "no duplicates" would score 9/16, so a useful score has to be well above that.
- **How it runs:** `npm run eval` in `tracker-tests/` sends each case to Claude through the app's real code. Errors
  such as a lost connection are reported separately, and never count as a pass or a fail.
- **Results:** [duplicate-check-eval-results.md](duplicate-check-eval-results.md)

**Limits:** the cases are made up, and each list is short (at most 10 problems). Claude's answers can vary, so a
single run is a sample, not a guarantee.

## Privacy and cost

- The student uses their own Anthropic key. It's kept in that browser, removed when they sign out, and never
  saved to Supabase or put in a backup.
- Titles and the new description are sent to Anthropic. The check can be turned off in Settings.
- Model: `claude-sonnet-5-5`, at $2 per million tokens in and $10 per million out. Each evaluation run
  records its average tokens per check and what it cost.
