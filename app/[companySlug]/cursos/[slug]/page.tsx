import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { BuyButton } from '@/components/store/BuyButton'
import type { Trail } from '@/lib/types'

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(cents / 100)
}

export default async function CursoPage({
  params,
}: {
  params: Promise<{ companySlug: string; slug: string }>
}) {
  const { companySlug, slug } = await params
  const admin = createAdminClient()

  const { data: trail } = await admin
    .from('trails')
    .select(
      'id, title, description, cover_url, price_cents, currency, slug, company_id, modules(id, pills(id)), companies!inner(slug, name)'
    )
    .eq('slug', slug)
    .eq('is_public_for_sale', true)
    .eq('status', 'published')
    .eq('companies.slug', companySlug)
    .maybeSingle()

  if (!trail) notFound()

  type TrailWithCompany = Trail & {
    modules: { id: string; pills: { id: string }[] }[]
    companies: { slug: string; name: string }
  }
  const t = trail as unknown as TrailWithCompany
  const totalPills = (t.modules ?? []).reduce((sum, m) => sum + (m.pills?.length ?? 0), 0)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-12">
        {t.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.cover_url} alt={t.title} className="w-full h-56 object-cover rounded-2xl mb-8" />
        )}

        <p className="text-sm font-medium text-indigo-600">{t.companies.name}</p>
        <h1 className="text-3xl font-bold text-gray-900 mt-1">{t.title}</h1>
        <p className="text-gray-600 mt-3 leading-relaxed whitespace-pre-wrap">
          {t.description || 'Sem descrição.'}
        </p>

        <div className="mt-6 flex items-center gap-2 text-sm text-gray-500">
          <span>📚 {(t.modules ?? []).length} módulos</span>
          <span>·</span>
          <span>🎯 {totalPills} aulas</span>
        </div>

        <div className="mt-10 bg-white rounded-2xl border border-gray-100 p-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">Acesso vitalício</p>
            <p className="text-3xl font-bold text-gray-900">
              {t.price_cents ? formatPrice(t.price_cents, t.currency) : '—'}
            </p>
          </div>
          <BuyButton slug={slug} />
        </div>
      </div>
    </div>
  )
}
