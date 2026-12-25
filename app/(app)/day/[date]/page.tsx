import { Suspense } from "react";
import type { Metadata } from "next";

import { DayView } from "@/components/day/day-view";

export const metadata: Metadata = { title: "Day" };

export default function DayPage({ params }: PageProps<"/day/[date]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <RequestedDay params={params} />
    </Suspense>
  );
}

async function RequestedDay({ params }: Pick<PageProps<"/day/[date]">, "params">) {
  const { date } = await params;
  return <DayView date={date} />;
}
