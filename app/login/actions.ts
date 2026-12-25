"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { isAllowedEmail } from "@/lib/auth/allowlist";
import { safeNextPath } from "@/lib/auth/safe-redirect";
import { createClient } from "@/lib/supabase/server";

export type LoginState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendMagicLink(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = safeNextPath(String(formData.get("next") ?? ""));

  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Enter a valid email address." };
  }

  // Same response for allowed and unknown emails, so the form doesn't reveal
  // which address owns this app. Unknown emails simply get nothing.
  if (!isAllowedEmail(email)) {
    return { status: "sent", email };
  }

  const origin = await siteOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    console.error("signInWithOtp failed", error.message);
    return { status: "error", message: "Couldn't send the link. Try again in a minute." };
  }

  return { status: "sent", email };
}

export type CodeState = { error: string | null };

/**
 * Signs in with the code from the email. An installed iPhone app needs this:
 * links in emails open in Safari, which doesn't share its session with the app.
 */
export async function verifyCode(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const token = String(formData.get("code") ?? "").replace(/\s/g, "");
  const next = safeNextPath(String(formData.get("next") ?? ""));
  const wrong = { error: "That code is wrong or has expired. Check it, or ask for a new one." };

  if (!/^\d{6,10}$/.test(token) || !isAllowedEmail(email)) return wrong;

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    console.error("verifyOtp failed", error.message);
    return wrong;
  }
  redirect(next);
}

async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}
