import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/current-user";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3 sm:px-6">
        <span className="font-semibold">marianne</span>
        <div className="flex items-center gap-3">
          <Suspense fallback={null}>
            <SignedInAs />
          </Suspense>
          <form action="/auth/signout" method="post">
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-2 px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-semibold">Today</h1>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <Today />
        </Suspense>
      </main>
    </div>
  );
}

async function SignedInAs() {
  const user = await getCurrentUser();
  return <span className="hidden text-sm text-muted-foreground sm:inline">{user.email}</span>;
}

async function Today() {
  // Verifies the session before any data loads. Habits arrive in Phase 2.
  await getCurrentUser();
  return (
    <p className="text-sm text-muted-foreground">
      No habits yet. Creating habits arrives in Phase 2.
    </p>
  );
}
