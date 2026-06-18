import { createClient } from '@/lib/supabase/server'
import type { User } from '@/lib/types'

/**
 * Retorna o perfil completo do usuário logado (tabela users),
 * ou null se não estiver autenticado.
 */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error || !profile) return null
  return profile as User
}
