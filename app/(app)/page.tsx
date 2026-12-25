import { Suspense } from "react";

import { DayView } from "@/components/day/day-view";

export default function TodayPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <DayView />
    </Suspense>
  );
}
