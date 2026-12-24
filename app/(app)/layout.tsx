import { Suspense } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/current-user";

const NAV = [
  { href: "/", label: "Today" },
  { href: "/habits", label: "Habits" },
  { href: "/settings", label: "Settings" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center gap-1 border-b px-2 py-2 sm:px-6">
        <span className="hidden pr-3 font-semibold sm:inline">marianne</span>
        <nav className="flex">
          {NAV.map(({ href, label }) => (
            <Button key={href} asChild variant="ghost" size="lg">
              <Link href={href}>{label}</Link>
            </Button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <Suspense fallback={null}>
            <SignedInAs />
          </Suspense>
          <form action="/auth/signout" method="post">
            <Button type="submit" variant="ghost" size="lg">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

async function SignedInAs() {
  const user = await getCurrentUser();
  return <span className="hidden text-sm text-muted-foreground sm:inline">{user.email}</span>;
}
