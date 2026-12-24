"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-start gap-3">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">Your data couldn&apos;t be loaded. Try again in a moment.</p>
      <Button size="lg" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
