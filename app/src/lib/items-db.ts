import type { Item } from "@/lib/item";
import {
  AREA_COLORS,
  AREA_FOR_TYPE,
  itemToRow,
  rowToItem,
  statusFor,
  type AreaName,
  type NewItem,
  type TaskRow,
} from "@/lib/item-row";
import { supabase } from "@/lib/supabase";

/** Area name -> area id, for the signed-in user. */
export type AreaIds = Partial<Record<string, string>>;

/**
 * Makes sure the user has a School, Work, and Internship area, and returns
 * every area they own. Safe to run on every load: existing areas are kept.
 */
export async function ensureAreas(userId: string): Promise<AreaIds> {
  const needed = Object.values(AREA_FOR_TYPE) as AreaName[];
  const { error: upsertError } = await supabase.from("areas").upsert(
    needed.map((name) => ({ user_id: userId, name, color: AREA_COLORS[name] })),
    { onConflict: "user_id,name", ignoreDuplicates: true },
  );
  if (upsertError) throw upsertError;

  const { data, error } = await supabase.from("areas").select("id, name");
  if (error) throw error;
  return Object.fromEntries(data.map((a) => [a.name, a.id]));
}

/** Loads the user's v1 items. RLS returns only rows the user owns. */
export async function loadItems(areaIds: AreaIds): Promise<Item[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("id, area_id, title, due_date, due_time, status, created_at")
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });
  if (error) throw error;

  const nameForId = new Map(Object.entries(areaIds).map(([name, id]) => [id, name]));
  return (data as TaskRow[])
    .map((row) => rowToItem(row, nameForId.get(row.area_id) ?? ""))
    .filter((item): item is Item => item !== null);
}

export async function addItem(item: NewItem, userId: string, areaIds: AreaIds): Promise<void> {
  const areaId = areaIds[AREA_FOR_TYPE[item.type]];
  if (!areaId) throw new Error(`No ${AREA_FOR_TYPE[item.type]} area`);
  const { error } = await supabase.from("tasks").insert(itemToRow(item, userId, areaId));
  if (error) throw error;
}

export async function setDone(id: string, done: boolean): Promise<void> {
  const { error, count } = await supabase
    .from("tasks")
    .update({ status: statusFor(done) }, { count: "exact" })
    .eq("id", id);
  if (error) throw error;
  // RLS hides rows you don't own, so a blocked update changes 0 rows, not an error.
  // if (count === 0) throw new Error("Task not found");
}
