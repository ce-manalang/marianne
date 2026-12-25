"use client";

import { useId, useOptimistic, useRef, useState, useTransition } from "react";
import { ArrowRight, ChevronDown, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DayItem } from "@/lib/days/queries";
import { formatTime } from "@/lib/habits/format";

import { addTodo, deleteTodo, moveTodo, saveAnswer, setDone, type ActionResult } from "./actions";

function useAction() {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>, onDone?: () => void) =>
    startTransition(async () => {
      try {
        const result = await action();
        if (result?.error) toast.error(result.error);
        else onDone?.();
      } catch (error) {
        // Redirects also arrive as errors, and Next.js has to handle those.
        if (typeof error === "object" && error !== null && "digest" in error) throw error;
        toast.error("Couldn't reach the server. Check your connection and try again.");
      }
    });
  return [pending, run] as const;
}

function DoneCheckbox({ item }: { item: DayItem }) {
  const [, run] = useAction();
  const [done, setOptimisticDone] = useOptimistic(item.done_at !== null);
  return (
    // The label pads the box out to a finger-sized target.
    <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        checked={done}
        aria-label={`Done: ${item.title}`}
        className="size-5 cursor-pointer accent-primary"
        onChange={(event) => {
          const next = event.target.checked;
          run(async () => {
            setOptimisticDone(next);
            return setDone(item.id, next);
          });
        }}
      />
    </label>
  );
}

export function HabitItem({ item }: { item: DayItem }) {
  const [open, setOpen] = useState(false);
  const [pending, run] = useAction();
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const panelId = useId();

  return (
    <li id={`item-${item.id}`} className="scroll-mt-4 px-1 py-1">
      <div className="flex items-start">
        <DoneCheckbox item={item} />
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="min-w-0 flex-1">
            <span className={item.done_at ? "block break-words text-muted-foreground" : "block font-medium break-words"}>
              {item.title}
            </span>
            {!open && item.answer && (
              <span className="line-clamp-3 text-sm break-words whitespace-pre-line text-muted-foreground">
                {item.answer}
              </span>
            )}
          </span>
          {item.time_of_day && (
            <span className="shrink-0 text-sm text-muted-foreground">{formatTime(item.time_of_day)}</span>
          )}
          <ChevronDown
            aria-hidden
            className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {/* Hidden rather than removed, so closing it doesn't lose typed text. */}
      <form
        id={panelId}
        hidden={!open}
        onSubmit={(event) => {
          event.preventDefault();
          const text = answerRef.current?.value ?? "";
          run(() => saveAnswer(item.id, text), () => setOpen(false));
        }}
        className={open ? "flex flex-col gap-2 pt-1 pr-2 pb-3 pl-13" : undefined}
      >
        <label htmlFor={`${panelId}-answer`} className="text-sm text-muted-foreground">
          {item.prompt || "Your answer"}
        </label>
        <textarea
          id={`${panelId}-answer`}
          ref={answerRef}
          rows={3}
          maxLength={20_000}
          defaultValue={item.answer}
          className="field-sizing-content min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button type="submit" size="lg" disabled={pending} className="self-start">
          {pending ? "Saving…" : "Save"}
        </Button>
      </form>
    </li>
  );
}

export function TodoItem({ item, date, moveTo }: { item: DayItem; date: string; moveTo: string | null }) {
  const [pending, run] = useAction();
  return (
    <li className="flex items-center px-1 py-1">
      <DoneCheckbox item={item} />
      <span className={`min-w-0 flex-1 px-2 break-words ${item.done_at ? "text-muted-foreground line-through" : ""}`}>
        {item.title}
      </span>
      {moveTo && !item.done_at && (
        <Button
          variant="ghost"
          size="lg"
          disabled={pending}
          aria-label={`Move ${item.title} to ${moveTo}`}
          onClick={() => run(() => moveTodo(item.id, date))}
        >
          <ArrowRight />
          {moveTo}
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-lg"
        disabled={pending}
        aria-label={`Delete ${item.title}`}
        onClick={() => {
          if (window.confirm(`Delete "${item.title}"?`)) run(() => deleteTodo(item.id));
        }}
      >
        <Trash2 />
      </Button>
    </li>
  );
}

export function AddTodo({ dayId }: { dayId: string }) {
  const [title, setTitle] = useState("");
  const [pending, run] = useAction();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim() || pending) return;
        run(() => addTodo(dayId, title), () => setTitle(""));
      }}
      className="flex gap-2"
    >
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={200}
        aria-label="New to-do"
        placeholder="Add a to-do"
        className="h-10"
      />
      <Button type="submit" size="lg" variant="outline" disabled={pending} className="h-10">
        {pending ? "Adding…" : "Add"}
      </Button>
    </form>
  );
}
