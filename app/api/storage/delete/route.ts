import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { deleteObjects } from '@/lib/r2'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('users')
    .select('role, company_id')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'manager')) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const keys = body?.keys as string[] | undefined

  if (!keys || keys.length === 0) {
    return NextResponse.json({ error: 'Nenhuma chave informada.' }, { status: 400 })
  }

  // Garante que o gestor só apaga arquivos da própria empresa (chave começa com company_id/)
  if (profile.role === 'manager') {
    const allowed = keys.every((k) => k.startsWith(`${profile.company_id}/`))
    if (!allowed) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
  }

  await deleteObjects(keys)

  return NextResponse.json({ ok: true })
}
