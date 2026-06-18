import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const PLAN_LIMITS: Record<string, number> = {
  starter: 10,
  growth: 50,
  pro: 200,
  enterprise: 999,
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const { data: caller } = await supabase
    .from('users').select('role').eq('id', user.id).single()
  if (caller?.role !== 'admin') {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const plan = body?.plan as string | undefined
  const maxUsers = body?.max_users as number | undefined
  const active = body?.active as boolean | undefined

  const update: Record<string, unknown> = {}
  if (plan) {
    update.plan = plan
    // Atualiza limite automaticamente ao mudar plano, a menos que um valor explícito seja enviado
    if (maxUsers === undefined) update.max_users = PLAN_LIMITS[plan] ?? 10
  }
  if (maxUsers !== undefined) update.max_users = maxUsers
  if (active !== undefined) update.active = active

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'Nenhum campo para atualizar.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { error } = await admin.from('companies').update(update).eq('id', id)

  if (error) {
    return NextResponse.json({ error: 'Erro ao atualizar empresa.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
