import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isReservedSlug } from '@/lib/utils'
import { isRateLimited, getClientIp } from '@/lib/rateLimit'

const PLAN_LIMITS: Record<string, number> = {
  starter: 10,
  growth: 50,
  pro: 200,
}

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '') // remove acentos
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'empresa'
  )
}

export async function POST(request: Request) {
  // Evita spam de cadastros de empresa a partir do mesmo IP
  if (isRateLimited(`cadastro:ip:${getClientIp(request)}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ error: 'Muitas tentativas. Tente novamente mais tarde.' }, { status: 429 })
  }

  const admin = createAdminClient()

  // 1) Valida entrada
  const body = await request.json().catch(() => null)
  const companyName = (body?.company_name ?? '').trim()
  const fullName = (body?.full_name ?? '').trim()
  const email = (body?.email ?? '').trim().toLowerCase()
  const password = (body?.password ?? '').trim()

  if (!companyName || !fullName || !email || password.length < 6) {
    return NextResponse.json(
      { error: 'Preencha empresa, seu nome, e-mail e senha (mínimo 6 caracteres).' },
      { status: 400 }
    )
  }

  // 2) Gera um slug único para a empresa
  const base = slugify(companyName)
  let slug = base
  for (let i = 2; ; i++) {
    if (isReservedSlug(slug)) {
      slug = `${base}-${i}`
      continue
    }
    const { data: exists } = await admin
      .from('companies')
      .select('id')
      .eq('slug', slug)
      .maybeSingle()
    if (!exists) break
    slug = `${base}-${i}`
  }

  // 3) Cria o usuário no Auth
  const { data: created, error: userErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (userErr || !created.user) {
    const msg = userErr?.message?.includes('already')
      ? 'Já existe uma conta com este e-mail.'
      : 'Erro ao criar a conta. Tente novamente.'
    return NextResponse.json({ error: msg }, { status: 400 })
  }
  const userId = created.user.id

  // 4) Cria a empresa
  const { data: company, error: companyErr } = await admin
    .from('companies')
    .insert({
      name: companyName,
      slug,
      plan: 'starter',
      max_users: PLAN_LIMITS.starter,
    })
    .select()
    .single()

  if (companyErr || !company) {
    await admin.auth.admin.deleteUser(userId) // rollback
    return NextResponse.json({ error: 'Erro ao criar a empresa.' }, { status: 400 })
  }

  // 5) Cria a marca padrão da empresa
  await admin.from('brand_configs').insert({
    company_id: company.id,
    platform_name: companyName,
  })

  // 6) Cria o perfil do gestor (dono)
  const { error: profileErr } = await admin.from('users').insert({
    id: userId,
    company_id: company.id,
    full_name: fullName,
    email,
    role: 'manager',
  })

  if (profileErr) {
    // rollback: remove empresa (cascade) e o auth user
    await admin.from('companies').delete().eq('id', company.id)
    await admin.auth.admin.deleteUser(userId)
    return NextResponse.json({ error: 'Erro ao finalizar o cadastro.' }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}
