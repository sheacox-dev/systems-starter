import { sideForType, type Item, type ItemType } from "@/lib/item";

/**
 * How a v1 Item is stored in Supabase: every item is a row in public.tasks,
 * and its type is decided by the area the task belongs to.
 */
export const AREA_FOR_TYPE = {
  assignment: "School",
  shift: "Work",
  internship: "Internship",
} as const satisfies Record<ItemType, string>;

export type AreaName = (typeof AREA_FOR_TYPE)[ItemType];

/** Default colors for areas the app creates for a new user. */
export const AREA_COLORS: Record<AreaName, string> = {
  School: "#3B82F6",
  Work: "#F59E0B",
  Internship: "#10B981",
};

/** The columns of public.tasks the app reads. */
export type TaskRow = {
  id: string;
  area_id: string;
  title: string;
  due_date: string | null;
  /** Postgres "time" comes back as HH:MM:SS. */
  due_time: string | null;
  status: string;
  created_at: string;
};

/** The columns the app sends when it adds a task. */
export type NewTaskRow = {
  user_id: string;
  area_id: string;
  title: string;
  due_date: string;
  due_time: string | null;
  status: "to_do";
};

export function typeForArea(areaName: string): ItemType | null {
  for (const type of Object.keys(AREA_FOR_TYPE) as ItemType[]) {
    if (AREA_FOR_TYPE[type] === areaName) return type;
  }
  return null; // e.g. "Social": not part of v1
}

/**
 * Turns a task row into a v1 Item, or null if its area isn't one v1 shows.
 * "to_do" and "in_progress" both count as unfinished.
 */
export function rowToItem(row: TaskRow, areaName: string): Item | null {
  const type = typeForArea(areaName);
  if (!type) return null;
  return {
    id: row.id,
    name: row.title,
    side: sideForType(type),
    type,
    dueDate: row.due_date ?? "", // no date: dueAt() gives null (S3-AC5, P4)
    dueTime: row.due_time ? row.due_time.slice(0, 5) : null,
    done: row.status === "done",
    createdAt: row.created_at,
  };
}

/** What the add form collects. */
export type NewItem = {
  name: string;
  type: ItemType;
  dueDate: string;
  dueTime: string | null;
};

export function itemToRow(item: NewItem, userId: string, areaId: string): NewTaskRow {
  return {
    user_id: userId,
    area_id: areaId,
    title: item.name.trim(),
    due_date: item.dueDate,
    due_time: item.dueTime || null,
    status: "to_do",
  };
}

export function statusFor(done: boolean): "done" | "to_do" {
  return done ? "done" : "to_do";
}
