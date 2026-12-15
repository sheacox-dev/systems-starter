# AI feature: Smart quick-add

**What goes in:** text the student pastes from somewhere else, such as a Canvas announcement, a professor's email or a message from a work manager, plus today's date so phrases like "next Friday" can be worked out.

**What comes out:** one item with the same fields as the Add form: `name` (short), `type` (`assignment`, `shift` or `internship`), `dueDate` (YYYY-MM-DD) and `dueTime` (HH:MM, or empty). If the text isn't a task, shift or internship duty, it returns `"not_a_task"` instead.

**What the user does with it:** the fields fill in the Add form. The student checks them, fixes anything wrong and clicks Add. Nothing is saved without the student clicking Add.

**When the model is wrong:** the student sees the wrong value in the form before saving and can change it. If the model can't find a task, or the call fails, the form stays empty and shows a message, so the student can type the item in by hand as they do now. The AI is a shortcut, not the only way to add an item.

## Cost estimate

- **Tokens per call:** about 476 input and 47 output, the averages from the 16/16 eval run (`specs/ai-eval-results.md`, prompt `bb379af`).
- **Price:** `gemini-3.5-flash-lite` at $0.30 per 1M input tokens and $2.50 per 1M output tokens.
- **Per call:** 476 × $0.30 / 1M + 47 × $2.50 / 1M ≈ $0.00014 + $0.00012 ≈ **$0.00026**.
- **Per month:** at 20 calls a day (600 calls in 30 days), about **$0.16**.
- **On the free tier:** **$0**, as long as usage stays under the free-tier limits.
