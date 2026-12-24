"use client";

import { startTransition, useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SettingsInput } from "@/lib/habits/validate";

import { saveSettings, type SettingsState } from "./actions";

const initialState: SettingsState = { status: "idle" };

export function SettingsForm({ settings, timezones }: { settings: SettingsInput; timezones: string[] }) {
  const [state, formAction, pending] = useActionState(saveSettings, initialState);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        // Submitting by hand stops React resetting the fields afterwards.
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="timezone">Timezone</Label>
        <select
          id="timezone"
          name="timezone"
          defaultValue={settings.timezone}
          className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
        >
          {timezones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">Decides when your day starts and when habits are due.</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="journal_reminder_time">Journal reminder</Label>
        <Input
          id="journal_reminder_time"
          name="journal_reminder_time"
          type="time"
          required
          defaultValue={settings.journal_reminder_time.slice(0, 5)}
          className="h-10 w-40"
        />
        <p className="text-xs text-muted-foreground">Reminders start in Phase 4. The time is saved for then.</p>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {!pending && state.status === "saved" && (
          <p role="status" className="text-sm text-muted-foreground">Saved</p>
        )}
        {!pending && state.status === "error" && (
          <p role="alert" className="text-sm text-destructive">{state.message}</p>
        )}
      </div>
    </form>
  );
}
