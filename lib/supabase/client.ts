import { createBrowserClient } from "@supabase/ssr";

import { supabaseEnv } from "@/lib/env";

/** Supabase client for Client Components. The session lives in cookies. */
export function createClient() {
  const { url, anonKey } = supabaseEnv();
  return createBrowserClient(url, anonKey);
}
