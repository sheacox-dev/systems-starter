import { beforeEach, describe, expect, it, vi } from "vitest";

// The real client throws on import without app/.env.local, and these tests
// must never touch the network, so every call goes to this fake instead.
vi.mock("@/lib/supabase", () => ({ supabase: { from: vi.fn() } }));

import { supabase } from "@/lib/supabase";
import { addItem, loadItems, setDone } from "@/lib/items-db";
import type { TaskRow } from "@/lib/item-row";

/**
 * A stand-in for a Supabase query: every builder method returns the same
 * object, and awaiting it gives `result`, like the real client does.
 */
function fakeQuery(result: unknown) {
  const query = {
    select: vi.fn(() => query),
    order: vi.fn(() => query),
    insert: vi.fn(() => query),
    update: vi.fn(() => query),
    eq: vi.fn(() => query),
    then: (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
  return query;
}

const from = vi.mocked(supabase.from);
const areaIds = { School: "area-school", Work: "area-work", Internship: "area-intern" };

beforeEach(() => {
  from.mockReset();
});

describe("S1-AC7: saved items survive a reload", () => {
  it("S1-AC7: shows every saved item after a reload, including whether it is done", async () => {
    const rows: TaskRow[] = [
      {
        id: "t1",
        area_id: "area-school",
        title: "Econ problem set",
        due_date: "2026-12-09",
        due_time: null,
        status: "done",
        created_at: "2026-12-07T18:00:00+00:00",
      },
      {
        id: "t2",
        area_id: "area-work",
        title: "Shift at cafe",
        due_date: "2026-12-10",
        due_time: "08:30:00",
        status: "to_do",
        created_at: "2026-12-07T18:05:00+00:00",
      },
    ];
    from.mockReturnValue(fakeQuery({ data: rows, error: null }) as never);

    const items = await loadItems(areaIds);

    expect(items.map((i) => [i.name, i.type, i.done])).toEqual([
      ["Econ problem set", "assignment", true],
      ["Shift at cafe", "shift", false],
    ]);
  });
});

describe("S1-AC12: the browser can't save a new item", () => {
  const newItem = {
    name: "Econ problem set",
    type: "assignment" as const,
    dueDate: "2026-12-09",
    dueTime: null,
  };

  it("S1-AC12: fails the save when the database rejects the item, so the form stays open", async () => {
    from.mockReturnValue(fakeQuery({ error: new Error("network down") }) as never);

    await expect(addItem(newItem, "u1", areaIds)).rejects.toThrow("network down");
  });

  it("S1-AC12: fails the save when the item's area is missing, without sending anything", async () => {
    await expect(addItem(newItem, "u1", { Work: "area-work" })).rejects.toThrow("No School area");
    expect(from).not.toHaveBeenCalled();
  });
});

describe("S1-AC16: a checkbox change can't be saved", () => {
  it("S1-AC16: fails when the database returns an error, so the check is undone", async () => {
    from.mockReturnValue(fakeQuery({ error: new Error("network down"), count: null }) as never);

    await expect(setDone("t1", true)).rejects.toThrow("network down");
  });

  it("S1-AC16: fails when no row changed (blocked by Row Level Security), instead of pretending it saved", async () => {
    from.mockReturnValue(fakeQuery({ error: null, count: 0 }) as never);

    await expect(setDone("t1", true)).rejects.toThrow("Task not found");
  });

  it("S1-AC16: succeeds and saves status 'done' when exactly one row changed", async () => {
    const query = fakeQuery({ error: null, count: 1 });
    from.mockReturnValue(query as never);

    await expect(setDone("t1", true)).resolves.toBeUndefined();
    expect(query.update).toHaveBeenCalledWith({ status: "done" }, { count: "exact" });
    expect(query.eq).toHaveBeenCalledWith("id", "t1");
  });
});
