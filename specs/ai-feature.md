# AI feature: Smart quick-add

**What goes in:** text the student pastes from somewhere else, such as a Canvas announcement, a professor's email or a message from a work manager, plus today's date so phrases like "next Friday" can be worked out.

**What comes out:** one item with the same fields as the Add form: `name` (short), `type` (`assignment`, `shift` or `internship`), `dueDate` (YYYY-MM-DD) and `dueTime` (HH:MM, or empty). If the text isn't a task, shift or internship duty, it returns `"not_a_task"` instead.

**What the user does with it:** the fields fill in the Add form. The student checks them, fixes anything wrong and
