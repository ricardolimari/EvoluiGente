import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { slugify, isReservedSlug } from '@/lib/utils'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const { data: caller } = await supabase
    .from('users')
    .select('role, company_id')
    .eq('id', user.id)
    .single()

  if (!caller || !['admin', 'manager'].includes(caller.role) || !caller.company_id) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const name = (body?.name ?? '').trim() || 'Minha Plataforma'

  const admin = createAdminClient()
  const baseSlug = slugify(name) || 'empresa'

  // Garante slug único, sem trocar o slug de quem já está usando esse mesmo texto
  let slug = baseSlug
  let suffix = 2
  while (true) {
    if (isReservedSlug(slug)) {
      slug = `${baseSlug}-${suffix++}`
      continue
    }
    const { data: conflict } = await admin
      .from('companies')
      .select('id')
      .eq('slug', slug)
      .neq('id', caller.company_id)
      .maybeSingle()

    if (!conflict) break
    slug = `${baseSlug}-${suffix++}`
  }

  const { error } = await admin
    .from('companies')
    .update({ name, slug })
    .eq('id', caller.company_id)

  if (error) {
    console.error('Erro ao sincronizar nome/slug da empresa:', error)
    return NextResponse.json({ error: 'Erro ao salvar.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, slug })
}
