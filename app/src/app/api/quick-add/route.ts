// POST /api/quick-add  { text, today }  →  { ok: true, item } | { ok: false, error, message }
// Runs only on the server, so GEMINI_API_KEY never reaches the browser.
import { forBrowser, runQuickAdd, type QuickAddError } from "@/lib/quick-add";

const STATUS: Record<QuickAddError, number> = {
  empty_input: 400,
  too_long: 400,
  bad_date: 400,
  not_configured: 500,
  rate_limited: 429,
  api_failed: 502,
  bad_output: 502,
  not_a_task: 200, // not a failure: the model did its job and found no task
};

export async function POST(request: Request) {
  let body: { text?: unknown; today?: unknown };
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  // Token usage is for the eval script only; forBrowser drops it.
  const result = forBrowser(await runQuickAdd(body.text, body.today));
  return Response.json(result, { status: result.ok ? 200 : STATUS[result.error] });
}
