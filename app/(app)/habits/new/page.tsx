import type { Metadata } from "next";

import { HabitForm } from "../habit-form";

export const metadata: Metadata = { title: "New habit" };

export default function NewHabitPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">New habit</h1>
      <HabitForm />
    </>
  );
}
