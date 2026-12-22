/**
 * Public Supabase settings. These are safe to expose to the browser (the anon
 * key only works together with RLS). Read lazily so `next build` doesn't fail
 * when they're absent, and fail loudly the first time they're actually needed.
 */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill them in.",
    );
  }

  return { url, anonKey };
}
