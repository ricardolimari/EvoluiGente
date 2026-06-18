import { createClient } from '@supabase/supabase-js'

/**
 * Cliente Supabase com a SERVICE ROLE KEY — ignora RLS.
 * USAR APENAS no servidor (API routes / Server Actions).
 * NUNCA importar em Client Components.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}
