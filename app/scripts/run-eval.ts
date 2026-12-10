// Eval for Smart quick-add (Lab 8, Part C).
// Runs every case in specs/ai-eval.csv through runQuickAdd, the exact function and prompt
// the /api/quick-add route uses, and appends the score to specs/ai-eval-results.md.
//
// Run from app/:  npm run eval
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { parse } from "csv-parse/sync";
import { runQuickAdd, type QuickAddResult, type QuickAddUsage } from "../src/lib/quick-add";

const APP_DIR = path.resolve(__dirname, "..");
const CASES_FILE = path.resolve(APP_DIR, "../specs/ai-eval.csv");
const RESULTS_FILE = path.resolve(APP_DIR, "../specs/ai-eval-results.md");
const PROMPT_FILE = "prompts/quick-add.md"; // relative to app/

const WAIT_BETWEEN_ROWS_MS = 5_000; // free tier: stay under the per-minute limit
const WAIT_AFTER_RATE_LIMIT_MS = 30_000;

type EvalCase = {
  id: string;
  today: string;
  input: string;
  expected_type: string;
  expected_date: string;
  expected_time: string;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function git(...args: string[]): string {
  return execFileSync("git", args, { cwd: APP_DIR, encoding: "utf8" }).trim();
}

/** Short hash of the last commit that changed the prompt, and whether it has edits since. */
function promptVersion(): { hash: string; uncommitted: boolean } {
  const hash = git("log", "-1", "--format=%h", "--", PROMPT_FILE) || "never committed";
  const uncommitted = git("status", "--porcelain", "--", PROMPT_FILE) !== "";
  return { hash, uncommitted };
}

function describeExpected(c: EvalCase): string {
  if (c.expected_type === "not_a_task") return "not_a_task";
  return `${c.expected_type} ${c.expected_date} ${c.expected_time || "(no time)"}`;
}

function describeGot(result: QuickAddResult): string {
  if (result.ok) {
    const { type, dueDate, dueTime } = result.item;
    return `${type} ${dueDate} ${dueTime ?? "(no time)"}`;
  }
  return result.error === "not_a_task" ? "not_a_task" : `error ${result.error}`;
}

/** The pass rules from the lab. The name is never compared. */
function passes(c: EvalCase, result: QuickAddResult): boolean {
  if (c.expected_type === "not_a_task") return !result.ok && result.error === "not_a_task";
  if (!result.ok) return false;
  const { type, dueDate, dueTime } = result.item;
  const expectedTime = c.expected_time === "" ? null : c.expected_time;
  return type === c.expected_type && dueDate === c.expected_date && dueTime === expectedTime;
}

function localNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

async function main() {
  // Same working directory and .env.local loading as `next dev`, so runQuickAdd behaves
  // exactly as it does in the app (it reads prompts/quick-add.md relative to here).
  process.chdir(APP_DIR);
  loadEnvConfig(APP_DIR, true);

  const model = process.env.GEMINI_MODEL;
  if (!process.env.GEMINI_API_KEY || !model) {
    console.error("GEMINI_API_KEY and GEMINI_MODEL must be set in app/.env.local. No calls made.");
    process.exit(1);
  }

  const prompt = promptVersion();
  if (prompt.uncommitted) {
    console.warn(
      `⚠️  ${PROMPT_FILE} has uncommitted changes. Results are recorded as "(uncommitted prompt)".`,
    );
  }

  const cases: EvalCase[] = parse(readFileSync(CASES_FILE, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  console.log(`Model: ${model}   Prompt: ${prompt.hash}${prompt.uncommitted ? " (uncommitted prompt)" : ""}`);
  console.log(`Running ${cases.length} cases, ${WAIT_BETWEEN_ROWS_MS / 1000}s apart…\n`);

  const failing: string[] = [];
  const usages: QuickAddUsage[] = [];

  for (const [i, c] of cases.entries()) {
    if (i > 0) await sleep(WAIT_BETWEEN_ROWS_MS);

    let result = await runQuickAdd(c.input, c.today);
    if (!result.ok && result.error === "rate_limited") {
      console.log(`${c.id.padStart(2)}  rate-limited, waiting ${WAIT_AFTER_RATE_LIMIT_MS / 1000}s and retrying once…`);
      await sleep(WAIT_AFTER_RATE_LIMIT_MS);
      result = await runQuickAdd(c.input, c.today);
    }
    if (result.usage) usages.push(result.usage);

    const ok = passes(c, result);
    if (!ok) failing.push(c.id);
    console.log(
      `${c.id.padStart(2)}  ${ok ? "PASS" : "FAIL"}  expected ${describeExpected(c).padEnd(30)}  got ${describeGot(result)}`,
    );
  }

  const passed = cases.length - failing.length;
  const totalIn = usages.reduce((sum, u) => sum + u.inputTokens, 0);
  const totalOut = usages.reduce((sum, u) => sum + u.outputTokens, 0);
  const totalThinking = usages.reduce((sum, u) => sum + u.thinkingTokens, 0);
  const calls = usages.length;

  const scoreLine = `Score: ${passed}/${cases.length}`;
  const failingLine = `Failing: ${failing.length ? failing.join(", ") : "none"}`;
  const tokensLine = calls
    ? `Tokens: ${fmt(totalIn)} in / ${fmt(totalOut)} out over ${calls} calls with usage; ` +
      `average ${fmt(totalIn / calls)} in / ${fmt(totalOut / calls)} out per call`
    : "Tokens: no calls returned usage";
  const thinkingLine =
    totalThinking > 0 ? `Thinking: ${fmt(totalThinking)} of the ${fmt(totalOut)} output tokens` : null;

  console.log(`\n${scoreLine}   ${failingLine}`);
  console.log(tokensLine);
  if (thinkingLine) console.log(thinkingLine);

  // Append this run to specs/ai-eval-results.md.
  if (!existsSync(RESULTS_FILE)) {
    writeFileSync(
      RESULTS_FILE,
      "# Smart quick-add eval results\n\nOne section per `npm run eval` run (cases: `specs/ai-eval.csv`).\n",
    );
  }
  const section = [
    "",
    `## ${localNow()}`,
    "",
    `- Model: \`${model}\``,
    `- Prompt: \`${prompt.hash}\`${prompt.uncommitted ? " (uncommitted prompt)" : ""} (${PROMPT_FILE})`,
    `- ${scoreLine}`,
    `- ${failingLine}`,
    `- ${tokensLine}`,
    ...(thinkingLine ? [`- ${thinkingLine}`] : []),
    "",
  ].join("\n");
  appendFileSync(RESULTS_FILE, section);
  console.log(`\nAppended to ${path.relative(process.cwd(), RESULTS_FILE)}`);
}

main().catch((err) => {
  console.error("Eval crashed:", err);
  process.exit(1);
});
