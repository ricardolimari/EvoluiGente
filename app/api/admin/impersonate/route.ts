import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Somente super admin pode impersonar
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('users')
    .select('role, company_id')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'manager')) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const email = body?.email as string | undefined

  if (!email) return NextResponse.json({ error: 'E-mail obrigatório.' }, { status: 400 })

  // Busca o perfil-alvo para validar a permissão
  const { data: target } = await admin
    .from('users')
    .select('id, role, company_id')
    .eq('email', email)
    .single()

  if (!target) {
    return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 })
  }

  // Nenhum admin impersona outro admin — evita que uma conta admin comprometida
  // assuma silenciosamente a identidade de outro administrador da plataforma.
  if (target.role === 'admin') {
    return NextResponse.json({ error: 'Não é possível impersonar outro administrador.' }, { status: 403 })
  }

  // Super admin acessa qualquer usuário (exceto outro admin, acima). Gestor só
  // acessa colaboradores da própria empresa.
  const isAllowed =
    profile.role === 'admin' ||
    (profile.role === 'manager' && target.role === 'collaborator' && target.company_id === profile.company_id)

  if (!isAllowed) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
  }

  const { data, error } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  })

  if (error || !data?.properties?.hashed_token) {
    return NextResponse.json({ error: error?.message ?? 'Erro ao gerar link.' }, { status: 500 })
  }

  // Registra a impersonação para auditoria — quem, quem foi impersonado, quando.
  await admin.from('impersonation_logs').insert({
    actor_id: user.id,
    target_id: target.id,
    target_email: email,
  })

  return NextResponse.json({ tokenHash: data.properties.hashed_token })
}
