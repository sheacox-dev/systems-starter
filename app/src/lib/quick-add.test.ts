import { describe, expect, it } from "vitest";
import { checkInput, forBrowser, MAX_INPUT_CHARS, parseQuickAddOutput } from "@/lib/quick-add";

const good = {
  isTask: true,
  name: "Econ problem set 4",
  type: "assignment",
  dueDate: "2026-12-11",
  dueTime: "23:59",
};

describe("parseQuickAddOutput (Zod check on the model's answer)", () => {
  it("accepts a good item", () => {
    expect(parseQuickAddOutput(good)).toEqual({
      name: "Econ problem set 4",
      type: "assignment",
      dueDate: "2026-12-11",
      dueTime: "23:59",
    });
  });

  it("accepts a null time", () => {
    expect(parseQuickAddOutput({ ...good, dueTime: null })).toMatchObject({ dueTime: null });
  });

  it("rejects a type that isn't assignment, shift or internship", () => {
    expect(parseQuickAddOutput({ ...good, type: "meeting" })).toBeNull();
  });

  it("rejects a bad date", () => {
    expect(parseQuickAddOutput({ ...good, dueDate: "12/11/2026" })).toBeNull();
    expect(parseQuickAddOutput({ ...good, dueDate: "next Friday" })).toBeNull();
    expect(parseQuickAddOutput({ ...good, dueDate: "2026-02-30" })).toBeNull();
  });

  it("rejects a bad time", () => {
    expect(parseQuickAddOutput({ ...good, dueTime: "11:59 PM" })).toBeNull();
    expect(parseQuickAddOutput({ ...good, dueTime: "24:00" })).toBeNull();
  });

  it("returns not_a_task when isTask is false", () => {
    expect(
      parseQuickAddOutput({ isTask: false, name: "", type: "assignment", dueDate: "", dueTime: null }),
    ).toBe("not_a_task");
  });

  it("rejects isTask: true with an empty name", () => {
    expect(parseQuickAddOutput({ ...good, name: "" })).toBeNull();
    expect(parseQuickAddOutput({ ...good, name: "   " })).toBeNull();
  });

  it("rejects isTask: true with a missing or empty dueDate", () => {
    const noDate: Partial<typeof good> = { ...good };
    delete noDate.dueDate;
    expect(parseQuickAddOutput(noDate)).toBeNull();
    expect(parseQuickAddOutput({ ...good, dueDate: "" })).toBeNull();
  });

  it("rejects output that isn't an object", () => {
    expect(parseQuickAddOutput("not_a_task")).toBeNull();
    expect(parseQuickAddOutput(null)).toBeNull();
  });
});

describe("checkInput (before any model call)", () => {
  it("rejects empty text", () => {
    expect(checkInput("", "2026-12-10")).toBe("empty_input");
    expect(checkInput("   \n ", "2026-12-10")).toBe("empty_input");
  });

  it(`rejects text longer than ${MAX_INPUT_CHARS} characters`, () => {
    expect(checkInput("a".repeat(MAX_INPUT_CHARS + 1), "2026-12-10")).toBe("too_long");
    expect(checkInput("a".repeat(MAX_INPUT_CHARS), "2026-12-10")).toBeNull();
  });

  it("rejects a missing or bad today date", () => {
    expect(checkInput("PS4 due Friday", undefined)).toBe("bad_date");
    expect(checkInput("PS4 due Friday", "2026-13-01")).toBe("bad_date");
  });
});

describe("forBrowser (what the route sends)", () => {
  const usage = { inputTokens: 500, outputTokens: 40, thinkingTokens: 0 };
  const item = { name: "PS4", type: "assignment" as const, dueDate: "2026-12-11", dueTime: null };

  it("drops usage from a success, keeping the same fields as before", () => {
    expect(forBrowser({ ok: true, item, usage })).toEqual({ ok: true, item });
  });

  it("drops usage from not_a_task, keeping error and message", () => {
    const sent = forBrowser({ ok: false, error: "not_a_task", message: "Not a task.", usage });
    expect(sent).toEqual({ ok: false, error: "not_a_task", message: "Not a task." });
    expect(sent).not.toHaveProperty("usage");
  });
});
