import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isReservedSlug } from '@/lib/utils'

const PLAN_LIMITS: Record<string, number> = {
  starter: 10,
  growth: 50,
  pro: 200,
  enterprise: 999,
}

function toSlug(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const { data: caller } = await supabase
    .from('users').select('role').eq('id', user.id).single()
  if (caller?.role !== 'admin') {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const companyName = (body?.company_name ?? '').trim()
  const plan = (body?.plan ?? 'starter') as string
  const managerName = (body?.manager_name ?? '').trim()
  const managerEmail = (body?.manager_email ?? '').trim().toLowerCase()
  const managerPassword = (body?.manager_password ?? '').trim()

  if (!companyName || !managerName || !managerEmail || !managerPassword) {
    return NextResponse.json({ error: 'Todos os campos são obrigatórios.' }, { status: 400 })
  }
  if (managerPassword.length < 6) {
    return NextResponse.json({ error: 'A senha precisa ter ao menos 6 caracteres.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const maxUsers = PLAN_LIMITS[plan] ?? 10

  // Gera slug único
  let slug = toSlug(companyName)
  const { data: existing } = await admin
    .from('companies').select('slug').like('slug', `${slug}%`)
  if ((existing && existing.length > 0) || isReservedSlug(slug)) {
    slug = `${slug}-${(existing?.length ?? 0) + 1}`
  }

  // 1) Cria a empresa
  const { data: company, error: companyErr } = await admin
    .from('companies')
    .insert({ name: companyName, slug, plan, max_users: maxUsers, active: true })
    .select()
    .single()

  if (companyErr || !company) {
    return NextResponse.json({ error: 'Erro ao criar empresa.' }, { status: 500 })
  }

  // 2) Cria brand_config padrão
  await admin.from('brand_configs').insert({
    company_id: company.id,
    platform_name: companyName,
    primary_color: '#6366F1',
    secondary_color: '#F59E0B',
  })

  // 3) Cria o gestor no Auth
  const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
    email: managerEmail,
    password: managerPassword,
    email_confirm: true,
  })

  if (authErr || !authUser.user) {
    await admin.from('companies').delete().eq('id', company.id)
    const msg = authErr?.message?.includes('already')
      ? 'Já existe uma conta com este e-mail.'
      : 'Erro ao criar o gestor.'
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  // 4) Insere o gestor em public.users
  const { error: userErr } = await admin.from('users').insert({
    id: authUser.user.id,
    company_id: company.id,
    full_name: managerName,
    email: managerEmail,
    role: 'manager',
  })

  if (userErr) {
    await admin.auth.admin.deleteUser(authUser.user.id)
    await admin.from('companies').delete().eq('id', company.id)
    return NextResponse.json({ error: 'Erro ao salvar o gestor.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, company_id: company.id })
}
