import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { isAllowedEmail } from "@/lib/auth/allowlist";
import { safeNextPath } from "@/lib/auth/safe-redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * Magic-link landing page. Supports both Supabase link styles:
 * - `?token_hash=…&type=email` (works across devices; needs the email template
 *   change described in the README)
 * - `?code=…` (PKCE default; only works in the browser that requested the link)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();
  let ok = false;

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  if (ok) {
    const { data } = await supabase.auth.getClaims();
    if (isAllowedEmail(data?.claims?.email as string | undefined)) {
      return NextResponse.redirect(new URL(next, request.url));
    }
    await supabase.auth.signOut();
  }

  return NextResponse.redirect(new URL("/auth/error", request.url));
}
