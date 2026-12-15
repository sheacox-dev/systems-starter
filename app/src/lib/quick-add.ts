// Smart quick-add (specs/ai-feature.md): pasted text in, one checked item out.
// Server-only: this file reads GEMINI_API_KEY. Only the API route and scripts import it,
// never browser code.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { ItemType } from "@/lib/item";

export const MAX_INPUT_CHARS = 2000;

export type QuickAddItem = {
  name: string;
  type: ItemType;
  /** YYYY-MM-DD */
  dueDate: string;
  /** HH:MM (24-hour), or null if the text gave no time. */
  dueTime: string | null;
};

export type QuickAddError =
  | "empty_input"
  | "too_long"
  | "bad_date"
  | "not_configured"
  | "rate_limited"
  | "api_failed"
  | "bad_output"
  | "not_a_task";

/** Tokens one Gemini call used (from usageMetadata). For the eval and cost notes only. */
export type QuickAddUsage = {
  inputTokens: number;
  /** Everything billed as output: the answer plus any hidden "thinking" tokens. */
  outputTokens: number;
  /** The part of outputTokens spent thinking (0 if the model doesn't think). */
  thinkingTokens: number;
};

/** What the browser gets. */
export type QuickAddResponse =
  | { ok: true; item: QuickAddItem }
  | { ok: false; error: QuickAddError; message: string };

/** What runQuickAdd returns: the browser response, plus usage when the model was called. */
export type QuickAddResult = QuickAddResponse & { usage?: QuickAddUsage };

/** Drops server-only fields (usage) so the browser gets exactly a QuickAddResponse. */
export function forBrowser(result: QuickAddResult): QuickAddResponse {
  if (result.ok) return { ok: true, item: result.item };
  return { ok: false, error: result.error, message: result.message };
}

export const ERROR_MESSAGES: Record<QuickAddError, string> = {
  empty_input: "Paste some text first.",
  too_long: `That's over ${MAX_INPUT_CHARS} characters. Paste just the part about the task.`,
  bad_date: "Couldn't read today's date. Reload the page and try again.",
  not_configured: "Smart quick-add isn't set up yet (no API key). You can still add items by hand.",
  rate_limited: "Too many requests right now. Wait a minute and try again.",
  api_failed: "Couldn't reach the AI. Try again, or add the item by hand.",
  bad_output: "The AI's answer didn't make sense. Add the item by hand or try again.",
  not_a_task: "That doesn't look like a task, shift or internship duty.",
};

function fail(error: QuickAddError): QuickAddResult {
  return { ok: false, error, message: ERROR_MESSAGES[error] };
}

/** True for a real calendar day in YYYY-MM-DD form (rejects 2026-02-30). */
export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// What the model must send back (option A: one flat object, isTask says which kind).
// Zod is the real check: the response schema below only asks the model nicely.
const taskSchema = z.object({
  isTask: z.literal(true),
  name: z.string().trim().min(1).max(100),
  type: z.enum(["assignment", "shift", "internship"]),
  dueDate: z.string().refine(isRealDate, "not a real YYYY-MM-DD date"),
  dueTime: z.string().regex(TIME_PATTERN).nullable(),
});
const notTaskSchema = z.object({ isTask: z.literal(false) });
export const modelOutputSchema = z.discriminatedUnion("isTask", [taskSchema, notTaskSchema]);

/**
 * Checks the model's output. Returns the item, "not_a_task", or null if the output
 * doesn't match the schema.
 */
export function parseQuickAddOutput(raw: unknown): QuickAddItem | "not_a_task" | null {
  const result = modelOutputSchema.safeParse(raw);
  if (!result.success) return null;
  if (!result.data.isTask) return "not_a_task";
  const { name, type, dueDate, dueTime } = result.data;
  return { name, type, dueDate, dueTime };
}

/** Checks the request before any model call. Returns an error, or null if it's fine. */
export function checkInput(text: unknown, today: unknown): QuickAddError | null {
  if (typeof text !== "string" || text.trim() === "") return "empty_input";
  if (text.length > MAX_INPUT_CHARS) return "too_long";
  if (typeof today !== "string" || !isRealDate(today)) return "bad_date";
  return null;
}

// Sent to Gemini as the response schema. Kept flat and simple so small models follow it.
const RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    isTask: { type: "boolean" },
    name: { type: "string" },
    type: { type: "string", enum: ["assignment", "shift", "internship"] },
    dueDate: { type: "string", description: "YYYY-MM-DD" },
    dueTime: { anyOf: [{ type: "string", description: "HH:MM, 24-hour" }, { type: "null" }] },
  },
  required: ["isTask", "name", "type", "dueDate", "dueTime"],
  propertyOrdering: ["isTask", "name", "type", "dueDate", "dueTime"],
};

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

async function loadPrompt(today: string): Promise<string> {
  const template = await readFile(path.join(process.cwd(), "prompts", "quick-add.md"), "utf8");
  const [y, m, d] = today.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return template.replaceAll("{{today}}", today).replaceAll("{{weekday}}", weekday);
}

/**
 * The one place the model is called. Used by the API route and by the Part C eval script.
 * Never throws: every failure comes back as { ok: false, error, message }.
 */
export async function runQuickAdd(text: unknown, today: unknown): Promise<QuickAddResult> {
  const inputError = checkInput(text, today);
  if (inputError) return fail(inputError);

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) {
    console.error("quick-add: GEMINI_API_KEY or GEMINI_MODEL is not set");
    return fail("not_configured");
  }

  let systemInstruction: string;
  try {
    systemInstruction = await loadPrompt(today as string);
  } catch (err) {
    console.error("quick-add: couldn't read prompts/quick-add.md", err);
    return fail("not_configured");
  }

  let output: string | undefined;
  let usage: QuickAddUsage | undefined;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: text as string,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseJsonSchema: RESPONSE_JSON_SCHEMA,
        temperature: 0,
      },
    });
    output = response.text;
    const meta = response.usageMetadata;
    if (meta) {
      const thinkingTokens = meta.thoughtsTokenCount ?? 0;
      usage = {
        inputTokens: meta.promptTokenCount ?? 0,
        outputTokens: (meta.candidatesTokenCount ?? 0) + thinkingTokens,
        thinkingTokens,
      };
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 429) {
      console.error("quick-add: rate-limited by Gemini");
      return fail("rate_limited");
    }
    console.error("quick-add: Gemini call failed", err instanceof ApiError ? err.status : "", err);
    return fail("api_failed");
  }

  let raw: unknown;
  try {
    raw = JSON.parse(output ?? "");
  } catch {
    console.error("quick-add: model output wasn't JSON", output);
    return fail("bad_output");
  }

  const parsed = parseQuickAddOutput(raw);
  if (parsed === null) {
    console.error("quick-add: model output failed the Zod check", raw);
    return fail("bad_output");
  }
  if (parsed === "not_a_task") return { ...fail("not_a_task"), usage };
  return { ok: true, item: parsed, usage };
}
