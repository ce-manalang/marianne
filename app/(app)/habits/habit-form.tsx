"use client";

import { startTransition, useActionState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DAY_NAMES } from "@/lib/habits/format";
import type { HabitInput } from "@/lib/habits/validate";

import { deleteHabit, saveHabit } from "./actions";

// Next keeps visited pages in memory; clear typed values when leaving the form.
function resetOnHide(form: HTMLFormElement | null) {
  return () => form?.reset();
}

export function HabitForm({ habit }: { habit?: HabitInput & { id: string } }) {
  const [state, formAction, saving] = useActionState(saveHabit.bind(null, habit?.id ?? null), {
    error: null,
  });
  const [deleting, startDelete] = useTransition();
  const busy = saving || deleting;

  return (
    <form
      ref={resetOnHide}
      action={formAction}
      onSubmit={(event) => {
        // Submitting by hand keeps what was typed when the server finds a mistake.
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required maxLength={80} defaultValue={habit?.name} className="h-10" />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="prompt">Question to ask</Label>
        <textarea
          id="prompt"
          name="prompt"
          rows={3}
          maxLength={500}
          defaultValue={habit?.prompt}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Days</legend>
        <div className="grid grid-cols-7 gap-1">
          {DAY_NAMES.map((name, day) => (
            <label
              key={name}
              className="flex h-10 cursor-pointer items-center justify-center rounded-lg border border-input text-xs select-none has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="checkbox"
                name="days"
                value={day}
                aria-label={name}
                defaultChecked={habit ? habit.days.includes(day) : true}
                className="sr-only"
              />
              <span aria-hidden>{name.slice(0, 3)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="time_of_day">Time</Label>
        <Input
          id="time_of_day"
          name="time_of_day"
          type="time"
          required
          defaultValue={habit?.time_of_day.slice(0, 5) ?? "09:00"}
          className="h-10 w-40"
        />
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" size="lg" disabled={busy}>
          {saving ? "Saving…" : "Save"}
        </Button>
        <Button asChild variant="ghost" size="lg">
          <Link href="/habits">Cancel</Link>
        </Button>
        {habit && (
          <Button
            type="button"
            variant="destructive"
            size="lg"
            disabled={busy}
            className="ml-auto"
            onClick={() => {
              if (!window.confirm(`Delete "${habit.name}"? This can't be undone.`)) return;
              startDelete(async () => {
                const result = await deleteHabit(habit.id);
                if (result?.error) toast.error(result.error);
              });
            }}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        )}
      </div>
    </form>
  );
}
