import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { addDays, canOpen, dayPath, moveTarget } from "@/lib/days/dates";
import { openDay } from "@/lib/days/queries";
import { DAY_NAMES } from "@/lib/habits/format";
import { getSettings } from "@/lib/habits/queries";
import { dayTitle, localDate, weekdayOf } from "@/lib/habits/schedule";

import { AddTodo, HabitItem, TodoItem } from "./items";
import { JournalEditor } from "./journal-editor";
import { RefreshOnReturn } from "./refresh-on-return";

/** One day's page. Without a date, it shows today. */
export async function DayView({ date: requested }: { date?: string }) {
  const settings = await getSettings();
  const today = localDate(new Date(), settings.timezone);
  const date = requested ?? today;
  if (!canOpen(date, today)) notFound();

  const day = await openDay(date);
  const habits = day.items.filter((item) => item.kind === "habit");
  const todos = day.items.filter((item) => item.kind === "todo");
  const doneCount = habits.filter((item) => item.done_at).length;
  const previous = addDays(date, -1);
  const next = addDays(date, 1);

  return (
    <>
      <RefreshOnReturn />
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">{dayTitle(date)}</h1>
          <p className="text-sm text-muted-foreground">
            {DAY_NAMES[weekdayOf(date)]}
            {date.slice(0, 4) !== today.slice(0, 4) && ` · ${date.slice(0, 4)}`}
            {habits.length > 0 && ` · ${doneCount} of ${habits.length} done`}
          </p>
        </div>
        <nav aria-label="Days" className="flex items-center">
          {date !== today && (
            <Button asChild variant="ghost" size="lg">
              <Link href="/">Today</Link>
            </Button>
          )}
          <Button asChild variant="ghost" size="icon-lg">
            <Link href={dayPath(previous, today)} aria-label="Previous day">
              <ChevronLeft />
            </Link>
          </Button>
          {canOpen(next, today) && (
            <Button asChild variant="ghost" size="icon-lg">
              <Link href={dayPath(next, today)} aria-label="Next day">
                <ChevronRight />
              </Link>
            </Button>
          )}
        </nav>
      </div>

      {habits.length > 0 ? (
        <ul aria-label="Habits" className="divide-y rounded-xl border">
          {habits.map((item) => (
            <HabitItem key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No habits on this day.{" "}
          {date >= today && (
            <Link href="/habits" className="text-foreground underline underline-offset-4">
              Set up your habits
            </Link>
          )}
        </p>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">To-dos</h2>
        {todos.length > 0 && (
          <ul aria-label="To-dos" className="divide-y rounded-xl border">
            {todos.map((item) => (
              <TodoItem key={item.id} item={item} date={date} moveTo={moveTarget(date, today)?.label ?? null} />
            ))}
          </ul>
        )}
        <AddTodo key={day.id} dayId={day.id} />
      </section>

      <JournalEditor key={day.id} dayId={day.id} journal={day.journal} />
    </>
  );
}
