import { Suspense } from "react";
import Link from "next/link";

import { formatTime } from "@/lib/habits/format";
import { getHabits, getSettings } from "@/lib/habits/queries";
import { dayTitle, habitsDueOn, localDate } from "@/lib/habits/schedule";

export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <Today />
    </Suspense>
  );
}

// A read-only preview. Answers and the journal arrive in Phase 3.
async function Today() {
  const [habits, settings] = await Promise.all([getHabits(), getSettings()]);
  const today = localDate(new Date(), settings.timezone);
  const due = habitsDueOn(habits, today);

  return (
    <>
      <h1 className="text-2xl font-semibold">{dayTitle(today)}</h1>
      {due.length > 0 ? (
        <ul className="divide-y rounded-xl border">
          {due.map((habit) => (
            <li key={habit.id} className="flex items-start justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium break-words">{habit.name}</p>
                <p className="text-sm break-words whitespace-pre-line text-muted-foreground">{habit.prompt}</p>
              </div>
              <span className="shrink-0 text-sm text-muted-foreground">{formatTime(habit.time_of_day)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Nothing is scheduled today.{" "}
          <Link href="/habits" className="text-foreground underline underline-offset-4">
            Set up your habits
          </Link>
        </p>
      )}
    </>
  );
}
