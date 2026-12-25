"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { Journal } from "@/lib/days/queries";
import { useReady } from "@/lib/use-ready";

import { saveJournal } from "./actions";

const SAVE_DELAY = 1000;
const RETRY_DELAY = 5000;

type Status = "idle" | "unsaved" | "saving" | "saved" | "error";

const STATUS_TEXT: Record<Status, string> = {
  idle: "",
  unsaved: "Unsaved changes",
  saving: "Saving…",
  saved: "Saved",
  error: "Not saved. Trying again…",
};

/** Give it `key={dayId}`, so text can never end up on another day. */
export function JournalEditor({ dayId, journal }: { dayId: string; journal: Journal }) {
  const ready = useReady();
  const [text, setText] = useState(journal.body);
  const [status, setStatus] = useState<Status>("idle");
  const [theirs, setTheirs] = useState<Journal | null>(null);

  // What's typed, and what the server is known to have. They live in refs
  // because saving runs from timers, outside rendering.
  const latest = useRef(journal.body);
  const saved = useRef(journal);
  const blocked = useRef(false); // waiting for a choice between two versions
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const save = useCallback(
    async function run() {
      clearTimeout(timer.current);
      if (busy.current || blocked.current) return;
      busy.current = true;
      try {
        // Loops to pick up anything typed while a save was on its way.
        while (latest.current !== saved.current.body) {
          setStatus("saving");
          const body = latest.current;
          const result = await saveJournal(dayId, body, saved.current.revision);
          if (result?.status === "conflict") {
            blocked.current = true;
            setTheirs(result.theirs);
            setStatus("unsaved");
            return;
          }
          if (result?.status !== "saved") throw new Error("Journal not saved");
          saved.current = { body, revision: result.revision };
          setStatus("saved");
        }
      } catch {
        setStatus("error");
        timer.current = setTimeout(run, RETRY_DELAY);
      } finally {
        busy.current = false;
      }
    },
    [dayId],
  );

  function change(value: string) {
    latest.current = value;
    setText(value);
    if (blocked.current) return;
    setStatus("unsaved");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, SAVE_DELAY);
  }

  function resolve(keepMine: boolean) {
    if (!theirs) return;
    saved.current = theirs;
    blocked.current = false;
    setTheirs(null);
    if (!keepMine) {
      latest.current = theirs.body;
      setText(theirs.body);
      setStatus("saved");
    }
    void save();
  }

  // A page refresh can bring a newer version. Take it unless there's unsaved text.
  useEffect(() => {
    if (journal.revision <= saved.current.revision) return;
    if (busy.current || latest.current !== saved.current.body) return;
    saved.current = journal;
    latest.current = journal.body;
    setText(journal.body);
  }, [journal]);

  // Save right away when leaving the page or switching apps.
  useEffect(() => {
    const onVisibility = () => void save();
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (latest.current !== saved.current.body) event.preventDefault();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onBeforeUnload);
      void save();
    };
  }, [save]);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">
          <label htmlFor="journal">Journal</label>
        </h2>
        <span role="status" className={status === "error" ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
          {STATUS_TEXT[status]}
        </span>
      </div>

      {theirs && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-destructive/50 p-3 text-sm">
          <p>This entry was changed on another device or tab. Your text below isn&apos;t saved yet. The other version is:</p>
          <p className="max-h-40 overflow-y-auto rounded-lg bg-muted p-2 break-words whitespace-pre-wrap">
            {theirs.body || "(empty)"}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={() => resolve(true)}>Keep mine</Button>
            <Button size="lg" variant="outline" onClick={() => resolve(false)}>Use the other one</Button>
          </div>
        </div>
      )}

      <textarea
        id="journal"
        value={text}
        readOnly={!ready}
        rows={10}
        maxLength={100_000}
        placeholder="How was the day?"
        onChange={(event) => change(event.target.value)}
        onBlur={() => void save()}
        className="field-sizing-content min-h-60 w-full rounded-xl border border-input bg-transparent px-3 py-2.5 text-base leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    </section>
  );
}
