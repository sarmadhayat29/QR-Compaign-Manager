import { createClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";

/** Server-only Supabase client with service role (redirects, scan inserts). */
export function createAdminClient() {
  const env = getEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "Service role key required for redirect/scan operations. Add SUPABASE_SERVICE_ROLE_KEY to .env.local (free tier).",
    );
  }

  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
