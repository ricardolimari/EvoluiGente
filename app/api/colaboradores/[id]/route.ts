import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: targetId } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const { data: caller } = await supabase
    .from('users')
    .select('role, company_id')
    .eq('id', user.id)
    .single()

  if (!caller || !['admin', 'manager'].includes(caller.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const { data: target } = await supabase
    .from('users')
    .select('role, company_id')
    .eq('id', targetId)
    .single()

  if (!target || target.company_id !== caller.company_id || target.role !== 'collaborator') {
    return NextResponse.json({ error: 'Colaborador não encontrado.' }, { status: 404 })
  }

  // Deleta do Auth — cascata limpa public.users, enrollments, progress e certificates
  const admin = createAdminClient()
  const { error } = await admin.auth.admin.deleteUser(targetId)

  if (error) {
    return NextResponse.json({ error: 'Erro ao excluir colaborador.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
