import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { deleteObjects } from '@/lib/r2'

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

export async function DELETE(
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

  const admin = createAdminClient()

  // Remove os arquivos de vídeo/PDF da empresa no R2 antes de excluir (cascade apaga o resto no banco)
  const { data: trails } = await admin.from('trails').select('id').eq('company_id', id)
  const trailIds = (trails ?? []).map((t) => t.id)

  if (trailIds.length > 0) {
    const { data: modules } = await admin.from('modules').select('id').in('trail_id', trailIds)
    const moduleIds = (modules ?? []).map((m) => m.id)

    if (moduleIds.length > 0) {
      const { data: pills } = await admin
        .from('pills')
        .select('content_url, type')
        .in('module_id', moduleIds)
        .in('type', ['video', 'pdf'])

      const keys = (pills ?? []).filter((p) => p.content_url).map((p) => p.content_url as string)
      if (keys.length > 0) {
        await deleteObjects(keys)
      }
    }
  }

  const { error } = await admin.from('companies').delete().eq('id', id)

  if (error) {
    console.error('Erro ao excluir empresa:', error)
    return NextResponse.json({ error: `Erro ao excluir empresa: ${error.message}` }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
