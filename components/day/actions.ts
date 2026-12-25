"use server";

import { refresh } from "next/cache";

import { getCurrentUser } from "@/lib/auth/current-user";
import { moveTarget } from "@/lib/days/dates";
import type { Journal } from "@/lib/days/queries";
import { getSettings } from "@/lib/habits/queries";
import { localDate } from "@/lib/habits/schedule";
import { createClient } from "@/lib/supabase/server";

/** `error` is null when the action worked. */
export type ActionResult = { error: string | null };

const OK: ActionResult = { error: null };
const GONE: ActionResult = { error: "That item is no longer on this day." };

function failed(action: string, error: { code?: string; message: string }, message: string): ActionResult {
  console.error(`${action} failed`, error.code, error.message);
  return { error: message };
}

export async function setDone(id: string, done: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("day_items")
    .update({ done_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("id");
  if (error) return failed("setDone", error, "Couldn't update that. Try again.");
  refresh();
  return data.length > 0 ? OK : GONE;
}

export async function saveAnswer(id: string, text: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  const answer = text.trim();
  if (answer.length > 20_000) return { error: "That answer is too long. Keep it under 20,000 characters." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("day_items")
    // Clearing an answer leaves the checkbox as it was.
    .update(answer ? { answer, done_at: new Date().toISOString() } : { answer })
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("id");
  if (error) return failed("saveAnswer", error, "Couldn't save your answer. Try again.");
  refresh();
  return data.length > 0 ? OK : GONE;
}

export async function addTodo(dayId: string, text: string): Promise<ActionResult> {
  await getCurrentUser();
  const title = text.trim();
  if (!title) return { error: "Type a to-do first." };
  if (title.length > 200) return { error: "Keep to-dos under 200 characters." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_todo", { p_day_id: dayId, p_title: title });
  if (error) return failed("addTodo", error, "Couldn't add the to-do. Try again.");
  refresh();
  return OK;
}

/** `date` is the day the to-do is on now. */
export async function moveTodo(id: string, date: string): Promise<ActionResult> {
  const settings = await getSettings();
  const target = moveTarget(date, localDate(new Date(), settings.timezone));
  if (!target) return { error: "That to-do can't move any later." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("move_todo", { p_item_id: id, p_date: target.date });
  if (error) return failed("moveTodo", error, "Couldn't move the to-do. Try again.");
  refresh();
  return data ? OK : GONE;
}

export async function deleteTodo(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("day_items")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id)
    .eq("kind", "todo");
  if (error) return failed("deleteTodo", error, "Couldn't delete the to-do. Try again.");
  refresh();
  return OK;
}

export type JournalResult =
  | { status: "saved"; revision: number }
  /** Someone (another tab or device) saved a newer version first. */
  | { status: "conflict"; theirs: Journal }
  | { status: "error" };

/** Doesn't refresh the page, so typing is never interrupted. */
export async function saveJournal(dayId: string, body: string, revision: number): Promise<JournalResult> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_journal", {
    p_day_id: dayId,
    p_body: body,
    p_revision: revision,
  });
  const row = (data as { saved: boolean; body: string; revision: number }[] | null)?.[0];
  if (error || !row) {
    console.error("saveJournal failed", error?.code, error?.message ?? "no row returned");
    return { status: "error" };
  }
  return row.saved
    ? { status: "saved", revision: row.revision }
    : { status: "conflict", theirs: { body: row.body, revision: row.revision } };
}
