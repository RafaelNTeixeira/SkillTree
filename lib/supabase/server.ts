/**
 * Server-side Supabase client, for use in Server Components, Route Handlers,
 * and Server Actions. Reads/writes auth cookies via Next's `cookies()`.
 */
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from './database.types';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: { name: string; value: string; options?: CookieOptions }[]
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` call fails in Server Components that can't write
            // cookies (e.g. during static rendering). Safe to ignore if you
            // have middleware refreshing sessions.
          }
        },
      },
    }
  );
}
