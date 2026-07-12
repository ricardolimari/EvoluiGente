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
  const moduleId    = body?.moduleId as string | undefined
  const orderedIds  = body?.orderedIds as string[] | undefined

  if (!moduleId || !orderedIds || orderedIds.length === 0) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 })
  }

  // Garante que o módulo pertence à empresa do usuário e que todas as pílulas são dele
  const { data: module } = await admin
    .from('modules')
    .select('id, trails!inner(company_id)')
    .eq('id', moduleId)
    .single()

  const moduleCompanyId = (module as unknown as { trails: { company_id: string } } | null)?.trails?.company_id

  if (!module || moduleCompanyId !== profile.company_id) {
    return NextResponse.json({ error: 'Módulo não encontrado.' }, { status: 404 })
  }

  const { data: pills } = await admin
    .from('pills')
    .select('id')
    .eq('module_id', moduleId)
    .in('id', orderedIds)

  if (!pills || pills.length !== orderedIds.length) {
    return NextResponse.json({ error: 'Pílula inválida na lista.' }, { status: 403 })
  }

  await Promise.all(
    orderedIds.map((id, index) =>
      admin.from('pills').update({ order_index: index }).eq('id', id)
    )
  )

  return NextResponse.json({ ok: true })
}
