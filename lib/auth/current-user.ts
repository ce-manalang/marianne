import "server-only";

import { redirect } from "next/navigation";

import { isAllowedEmail } from "@/lib/auth/allowlist";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
};

/**
 * Data Access Layer entry point. proxy.ts already redirects signed-out
 * visitors, but every server-side read of user data should go through here
 * too, so a missing proxy match can never expose data.
 *
 * Reads cookies, so callers must render inside <Suspense> (Cache Components).
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const email = claims?.email as string | undefined;

  if (!claims?.sub || !email || !isAllowedEmail(email)) {
    redirect("/login");
  }

  return { id: claims.sub, email };
}
