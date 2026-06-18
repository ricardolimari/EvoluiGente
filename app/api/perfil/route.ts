import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const fullName = (body?.full_name ?? '').trim()
  const email = (body?.email ?? '').trim().toLowerCase()
  const password = (body?.password ?? '').trim()

  if (!fullName) {
    return NextResponse.json({ error: 'O nome é obrigatório.' }, { status: 400 })
  }
  if (password && password.length < 6) {
    return NextResponse.json({ error: 'A nova senha precisa ter ao menos 6 caracteres.' }, { status: 400 })
  }

  const admin = createAdminClient()

  // Atualiza e-mail e/ou senha no Auth (sem precisar de confirmação por e-mail)
  const authUpdate: { email?: string; password?: string; email_confirm?: boolean } = {}
  if (email && email !== user.email) {
    authUpdate.email = email
    authUpdate.email_confirm = true
  }
  if (password) authUpdate.password = password

  if (Object.keys(authUpdate).length > 0) {
    const { error: authErr } = await admin.auth.admin.updateUserById(user.id, authUpdate)
    if (authErr) {
      const msg = authErr.message?.includes('already')
        ? 'Já existe uma conta com este e-mail.'
        : 'Erro ao atualizar e-mail/senha.'
      return NextResponse.json({ error: msg }, { status: 400 })
    }
  }

  // Atualiza o perfil na tabela users
  const { error: profileErr } = await admin
    .from('users')
    .update({ full_name: fullName, ...(email ? { email } : {}) })
    .eq('id', user.id)

  if (profileErr) {
    return NextResponse.json({ error: 'Erro ao salvar o perfil.' }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}
