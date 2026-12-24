import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getHabit } from "@/lib/habits/queries";

import { HabitForm } from "../habit-form";

export const metadata: Metadata = { title: "Edit habit" };

export default function EditHabitPage({ params }: PageProps<"/habits/[id]">) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Edit habit</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <EditHabit params={params} />
      </Suspense>
    </>
  );
}

async function EditHabit({ params }: Pick<PageProps<"/habits/[id]">, "params">) {
  const { id } = await params;
  const habit = await getHabit(id);
  if (!habit) notFound();
  return <HabitForm key={habit.updated_at} habit={habit} />;
}
