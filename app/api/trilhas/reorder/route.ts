import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function PATCH(request: Request) {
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
  const orderedIds = body?.orderedIds as string[] | undefined

  if (!orderedIds || orderedIds.length === 0) {
    return NextResponse.json({ error: 'Lista inválida.' }, { status: 400 })
  }

  // Garante que todas as trilhas pertencem à empresa do usuário
  const { data: trails } = await admin
    .from('trails')
    .select('id')
    .eq('company_id', profile.company_id)
    .in('id', orderedIds)

  if (!trails || trails.length !== orderedIds.length) {
    return NextResponse.json({ error: 'Trilha inválida na lista.' }, { status: 403 })
  }

  // Atualiza o order_index de cada trilha em paralelo
  await Promise.all(
    orderedIds.map((id, index) =>
      admin.from('trails').update({ order_index: index }).eq('id', id)
    )
  )

  return NextResponse.json({ ok: true })
}
