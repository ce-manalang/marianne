import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { DEFAULT_HABITS } from "@/lib/habits/defaults";
import { getHabits } from "@/lib/habits/queries";

import { AddDefaultHabits, HabitList } from "./habit-list";

export const metadata: Metadata = { title: "Habits" };

export default function HabitsPage() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Habits</h1>
        <Button asChild size="lg">
          <Link href="/habits/new">New habit</Link>
        </Button>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <Habits />
      </Suspense>
    </>
  );
}

async function Habits() {
  const habits = await getHabits();
  if (habits.length > 0) return <HabitList habits={habits} />;

  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border p-4">
      <p className="text-sm text-muted-foreground">
        No habits yet. Start with your Basecamp list ({DEFAULT_HABITS.map((h) => h.name).join(", ")}),
        then change the times to suit you.
      </p>
      <AddDefaultHabits count={DEFAULT_HABITS.length} />
    </div>
  );
}
