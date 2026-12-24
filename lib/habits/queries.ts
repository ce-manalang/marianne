import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/current-user";
import type { Schedule } from "@/lib/habits/schedule";
import type { SettingsInput } from "@/lib/habits/validate";
import { createClient } from "@/lib/supabase/server";

export type Habit = Schedule & {
  id: string;
  name: string;
  prompt: string;
  updated_at: string;
};

const HABIT_COLUMNS = "id, name, prompt, days, time_of_day, paused_at, updated_at";

/** Must match the column defaults in the settings migration. */
const DEFAULT_SETTINGS: SettingsInput = {
  timezone: "Asia/Manila",
  journal_reminder_time: "21:00",
};

export const getHabits = cache(async (): Promise<Habit[]> => {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("habits")
    .select(HABIT_COLUMNS)
    .eq("owner_id", user.id)
    .order("position")
    .order("created_at");
  if (error) throw new Error(`Loading habits failed: ${error.message}`);
  return data as Habit[];
});

export async function getHabit(id: string): Promise<Habit | null> {
  // Compared here rather than in SQL, so a malformed id is just "not found".
  return (await getHabits()).find((habit) => habit.id === id) ?? null;
}

export const getSettings = cache(async (): Promise<SettingsInput> => {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("settings")
    .select("timezone, journal_reminder_time")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Loading settings failed: ${error.message}`);
  return (data as SettingsInput | null) ?? DEFAULT_SETTINGS;
});
