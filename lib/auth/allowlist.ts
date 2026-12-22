/**
 * marianne is single-user. Only emails listed in ALLOWED_EMAILS (comma
 * separated, server-only env var) may request a magic link or use the app.
 * An empty or missing list allows nobody.
 */
export function parseAllowlist(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedEmail(
  email: string | null | undefined,
  raw: string | undefined = process.env.ALLOWED_EMAILS,
): boolean {
  if (!email) return false;
  return parseAllowlist(raw).includes(email.trim().toLowerCase());
}
