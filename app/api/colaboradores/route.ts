import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const supabase = await createClient()

  // 1) Verifica quem está chamando
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const { data: caller } = await supabase
    .from('users')
    .select('company_id, role')
    .eq('id', user.id)
    .single()

  if (!caller || !['admin', 'manager'].includes(caller.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  // 2) Valida os dados recebidos
  const body = await request.json().catch(() => null)
  const fullName = (body?.full_name ?? '').trim()
  const email = (body?.email ?? '').trim().toLowerCase()
  const password = (body?.password ?? '').trim()

  if (!fullName || !email || password.length < 6) {
    return NextResponse.json(
      { error: 'Preencha nome, e-mail e senha (mínimo 6 caracteres).' },
      { status: 400 }
    )
  }

  // 3) Cria o usuário no Auth + perfil (com service role)
  const admin = createAdminClient()

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (createError || !created.user) {
    const msg = createError?.message?.includes('already')
      ? 'Já existe um usuário com este e-mail.'
      : 'Erro ao criar o usuário. Tente novamente.'
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  const { error: profileError } = await admin.from('users').insert({
    id: created.user.id,
    company_id: caller.company_id, // empresa do gestor, nunca do cliente
    full_name: fullName,
    email,
    role: 'collaborator',
  })

  // Se falhar ao criar o perfil, desfaz a criação do auth user
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id)
    return NextResponse.json(
      { error: 'Erro ao salvar o perfil. Tente novamente.' },
      { status: 400 }
    )
  }

  return NextResponse.json({ ok: true })
}
