"use server";

import { refresh } from "next/cache";

import { getCurrentUser } from "@/lib/auth/current-user";
import { parseSettings } from "@/lib/habits/validate";
import { createClient } from "@/lib/supabase/server";

export type SettingsState = { status: "idle" | "saved" } | { status: "error"; message: string };

export async function saveSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await getCurrentUser();
  const parsed = parseSettings(formData);
  if (!parsed.ok) return { status: "error", message: parsed.message };

  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert({ ...parsed.value, owner_id: user.id });
  if (error) {
    console.error("saveSettings failed", error.code, error.message);
    return { status: "error", message: "Couldn't save your settings. Try again." };
  }
  refresh();
  return { status: "saved" };
}
