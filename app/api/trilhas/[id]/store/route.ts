import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const { data: caller } = await supabase
    .from('users')
    .select('role, company_id')
    .eq('id', user.id)
    .single()

  if (!caller || !['admin', 'manager'].includes(caller.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const isPublicForSale = !!body?.isPublicForSale
  const priceCents = body?.priceCents as number | null
  const slugInput = (body?.slug ?? '').trim().toLowerCase()
  const slug = slugInput.replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')

  if (isPublicForSale && (!slug || !priceCents || priceCents <= 0)) {
    return NextResponse.json(
      { error: 'Preencha preço e slug para colocar a trilha à venda.' },
      { status: 400 }
    )
  }

  const admin = createAdminClient()

  // Garante que a trilha pertence à empresa do gestor
  const { data: trail } = await admin
    .from('trails')
    .select('id, company_id, status')
    .eq('id', id)
    .eq('company_id', caller.company_id)
    .single()

  if (!trail) return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 })

  if (isPublicForSale && trail.status !== 'published') {
    return NextResponse.json(
      { error: 'Publique a trilha antes de colocá-la à venda na Evolui Store.' },
      { status: 400 }
    )
  }

  const { error } = await admin
    .from('trails')
    .update({
      is_public_for_sale: isPublicForSale,
      price_cents: isPublicForSale ? priceCents : null,
      slug: isPublicForSale ? slug : null,
    })
    .eq('id', id)

  if (error) {
    const msg = error.message.includes('trails_slug_key')
      ? 'Esse endereço já está em uso por outra trilha. Escolha outro.'
      : 'Erro ao salvar. Tente novamente.'
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  return NextResponse.json({ ok: true, slug: isPublicForSale ? slug : null })
}
