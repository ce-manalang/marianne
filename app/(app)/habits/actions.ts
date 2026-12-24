"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/current-user";
import { DEFAULT_HABITS } from "@/lib/habits/defaults";
import { parseHabit } from "@/lib/habits/validate";
import { createClient } from "@/lib/supabase/server";

/** `error` is null when the action worked. */
export type ActionResult = { error: string | null };

const OK: ActionResult = { error: null };
const UNIQUE_VIOLATION = "23505";

function failed(action: string, error: { code?: string; message: string }, message: string): ActionResult {
  console.error(`${action} failed`, error.code, error.message);
  return { error: message };
}

export async function saveHabit(
  id: string | null,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  const parsed = parseHabit(formData);
  if (!parsed.ok) return { error: parsed.message };

  const supabase = await createClient();
  let result;
  if (id) {
    result = await supabase
      .from("habits")
      .update(parsed.value)
      .eq("id", id)
      .eq("owner_id", user.id)
      .select("id");
  } else {
    const last = await supabase
      .from("habits")
      .select("position")
      .eq("owner_id", user.id)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (last.error) return failed("saveHabit", last.error, "Couldn't save the habit. Try again.");
    result = await supabase
      .from("habits")
      .insert({ ...parsed.value, owner_id: user.id, position: (last.data?.position ?? 0) + 1 })
      .select("id");
  }

  if (result.error?.code === UNIQUE_VIOLATION) {
    return { error: "You already have a habit with that name." };
  }
  if (result.error) return failed("saveHabit", result.error, "Couldn't save the habit. Try again.");
  if (result.data.length === 0) return { error: "That habit no longer exists." };

  redirect("/habits");
}

export async function setHabitPaused(id: string, paused: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("habits")
    .update({ paused_at: paused ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("owner_id", user.id);
  if (error) return failed("setHabitPaused", error, "Couldn't update the habit. Try again.");
  refresh();
  return OK;
}

export async function reorderHabits(ids: string[]): Promise<ActionResult> {
  await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("reorder_habits", { ids });
  if (error) return failed("reorderHabits", error, "Couldn't save the order. Try again.");
  refresh();
  return OK;
}

export async function deleteHabit(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase.from("habits").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return failed("deleteHabit", error, "Couldn't delete the habit. Try again.");
  redirect("/habits");
}

export async function addDefaultHabits(): Promise<ActionResult> {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("habits")
    .insert(DEFAULT_HABITS.map((habit, i) => ({ ...habit, owner_id: user.id, position: i + 1 })));
  // A second click hits the unique names, and the whole insert is refused.
  if (error && error.code !== UNIQUE_VIOLATION) {
    return failed("addDefaultHabits", error, "Couldn't add the habits. Try again.");
  }
  refresh();
  return OK;
}
