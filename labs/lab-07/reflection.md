1. Duplicate work, PR #1 and Noah's PR #3 built the same open-problems count. nobody noticed before both existed, so you got a merge conflict and the page now shows two badges. Dark mode gap the open-count badges don't have dark-mode colors
2. Test: S1-AC16: fails when no row changed (blocked by Row Level Security), instead of pretending it saved
- What broke it: commenting out one line in items-db.ts, if (count === 0) throw new Error("Task not found");
- What you saw: it failed on your computer and in GitHub Actions (promise resolved "undefined" instead of rejecting), then passed again after "Fix test".
- What didn't fail: the other S1-AC16 test, the one for a database error, kept passing during the break.
3. Two-open count badges, in lab07-NH, screen messages untested systems-starter