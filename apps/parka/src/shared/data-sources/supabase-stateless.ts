import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/shared/data-sources/db-schema';

/**
 * Client that keeps its session in memory only. Password recovery uses it so
 * it never touches the accounts signed in to this browser.
 */
export const supabaseStateless = () =>
  createClient<Database>(
    import.meta.env.PUBLIC_PARKA_SUPABASE_URL,
    import.meta.env.PUBLIC_PARKA_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
