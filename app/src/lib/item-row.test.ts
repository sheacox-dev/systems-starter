import { describe, expect, it } from "vitest";
import { itemToRow, rowToItem, statusFor, typeForArea, type TaskRow } from "@/lib/item-row";

const row: TaskRow = {
  id: "t1",
  area_id: "a1",
  title: "Econ problem set",
  due_date: "2026-12-04",
  due_time: "17:00:00",
  status: "to_do",
  created_at: "2026-12-03T18:00:00+00:00",
};

describe("typeForArea", () => {
  it("maps each v1 area to its type", () => {
    expect(typeForArea("School")).toBe("assignment");
    expect(typeForArea("Work")).toBe("shift");
    expect(typeForArea("Internship")).toBe("internship");
  });

  it("gives nothing for areas v1 doesn't show", () => {
    expect(typeForArea("Social")).toBeNull();
  });
});

describe("rowToItem", () => {
  it("turns a School task into an Assignment on the school side", () => {
    expect(rowToItem(row, "School")).toEqual({
      id: "t1",
      name: "Econ problem set",
      side: "school",
      type: "assignment",
      dueDate: "2026-12-04",
      dueTime: "17:00",
      done: false,
      createdAt: "2026-12-03T18:00:00+00:00",
    });
  });

  it("puts Work and Internship tasks on the work side (P1)", () => {
    expect(rowToItem(row, "Work")?.side).toBe("work");
    expect(rowToItem(row, "Internship")?.side).toBe("work");
  });

  it("keeps a missing time as null, so it means 11:59 PM (S1-AC10)", () => {
    expect(rowToItem({ ...row, due_time: null }, "School")?.dueTime).toBeNull();
  });

  it.each([
    ["done", true],
    ["to_do", false],
    ["in_progress", false],
  ])("status %s means done is %s", (status, done) => {
    expect(rowToItem({ ...row, status }, "School")?.done).toBe(done);
  });

  it("leaves out tasks in other areas", () => {
    expect(rowToItem(row, "Social")).toBeNull();
  });

  it("gives an empty date for a task with no due date (S3-AC5)", () => {
    expect(rowToItem({ ...row, due_date: null }, "School")?.dueDate).toBe("");
  });
});

describe("itemToRow", () => {
  it("builds the row to insert, trimming the name", () => {
    expect(
      itemToRow(
        { name: "  Shift at cafe ", type: "shift", dueDate: "2026-12-05", dueTime: "08:30" },
        "u1",
        "a2",
      ),
    ).toEqual({
      user_id: "u1",
      area_id: "a2",
      title: "Shift at cafe",
      due_date: "2026-12-05",
      due_time: "08:30",
      status: "to_do",
    });
  });

  it("stores a blank time as null", () => {
    const r = itemToRow({ name: "x", type: "assignment", dueDate: "2026-12-05", dueTime: "" }, "u", "a");
    expect(r.due_time).toBeNull();
  });
});

describe("statusFor", () => {
  it("maps the checkbox to a status", () => {
    expect(statusFor(true)).toBe("done");
    expect(statusFor(false)).toBe("to_do");
  });
});
