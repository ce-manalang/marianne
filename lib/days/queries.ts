import "server-only";

import { createClient } from "@/lib/supabase/server";

export type DayItem = {
  id: string;
  kind: "habit" | "todo";
  title: string;
  prompt: string;
  time_of_day: string | null;
  answer: string;
  done_at: string | null;
};

/** Revision 0 means nothing has been saved yet. */
export type Journal = { body: string; revision: number };

export type Day = { id: string; items: DayItem[]; journal: Journal };

/** Opens a day, creating it the first time. Call getCurrentUser() first. */
export async function openDay(date: string): Promise<Day> {
  const supabase = await createClient();
  const opened = await supabase.rpc("open_day", { p_date: date });
  if (opened.error) throw new Error(`Opening ${date} failed: ${opened.error.message}`);
  const id = opened.data as string;

  const [items, journal] = await Promise.all([
    supabase
      .from("day_items")
      .select("id, kind, title, prompt, time_of_day, answer, done_at")
      .eq("day_id", id)
      .order("position")
      .order("created_at"),
    supabase.from("journal_entries").select("body, revision").eq("day_id", id).maybeSingle(),
  ]);
  if (items.error) throw new Error(`Loading items failed: ${items.error.message}`);
  if (journal.error) throw new Error(`Loading the journal failed: ${journal.error.message}`);

  return {
    id,
    items: items.data as DayItem[],
    journal: (journal.data as Journal | null) ?? { body: "", revision: 0 },
  };
}
