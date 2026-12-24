"use client";

import { useTransition } from "react";
import { ArrowDown, ArrowUp, Pause, Play } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { formatDays, formatTime } from "@/lib/habits/format";
import type { Habit } from "@/lib/habits/queries";

import { addDefaultHabits, reorderHabits, setHabitPaused, type ActionResult } from "./actions";

function useAction() {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await action();
      if (result?.error) toast.error(result.error);
    });
  return [pending, run] as const;
}

export function HabitList({ habits }: { habits: Habit[] }) {
  const [pending, run] = useAction();

  function move(index: number, by: -1 | 1) {
    const ids = habits.map((habit) => habit.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    run(() => reorderHabits(ids));
  }

  return (
    <ul className="divide-y rounded-xl border" aria-busy={pending}>
      {habits.map((habit, i) => {
        const paused = habit.paused_at !== null;
        return (
          <li key={habit.id} className="flex items-center gap-1 p-2">
            <Link href={`/habits/${habit.id}`} className="min-w-0 flex-1 rounded-lg px-2 py-1 hover:bg-muted">
              <span className={paused ? "block truncate text-muted-foreground" : "block truncate font-medium"}>
                {habit.name}
              </span>
              <span className="block text-xs text-muted-foreground">
                {paused && "Paused · "}
                {formatDays(habit.days)} · {formatTime(habit.time_of_day)}
              </span>
            </Link>
            <Button
              variant="ghost"
              size="icon-lg"
              disabled={pending || i === 0}
              aria-label={`Move ${habit.name} up`}
              onClick={() => move(i, -1)}
            >
              <ArrowUp />
            </Button>
            <Button
              variant="ghost"
              size="icon-lg"
              disabled={pending || i === habits.length - 1}
              aria-label={`Move ${habit.name} down`}
              onClick={() => move(i, 1)}
            >
              <ArrowDown />
            </Button>
            <Button
              variant="ghost"
              size="icon-lg"
              disabled={pending}
              aria-label={`${paused ? "Resume" : "Pause"} ${habit.name}`}
              onClick={() => run(() => setHabitPaused(habit.id, !paused))}
            >
              {paused ? <Play /> : <Pause />}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

export function AddDefaultHabits({ count }: { count: number }) {
  const [pending, run] = useAction();
  return (
    <Button size="lg" disabled={pending} onClick={() => run(addDefaultHabits)}>
      {pending ? "Adding…" : `Add my ${count} habits`}
    </Button>
  );
}
