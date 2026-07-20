import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { BuyButton } from '@/components/store/BuyButton'
import { DEFAULT_BRAND } from '@/lib/brand'
import type { Trail } from '@/lib/types'

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(cents / 100)
}

function formatDuration(totalMinutes: number) {
  if (totalMinutes <= 0) return null
  const hours = Math.floor(totalMinutes / 60)
  const minutes = Math.round(totalMinutes % 60)
  if (hours === 0) return `${minutes} min`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}min`
}

const PILL_ICON: Record<string, string> = {
  video: '🎬',
  text: '📄',
  quiz: '❓',
  pdf: '📎',
}

type PillRow = { id: string; title: string; type: string; duration_sec: number | null; order_index: number }
type ModuleRow = { id: string; title: string; order_index: number; pills: PillRow[] }
type TrailWithExtras = Trail & {
  modules: ModuleRow[]
  companies: { slug: string; name: string }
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
      'id, title, description, cover_url, price_cents, currency, slug, company_id, modules(id, title, order_index, pills(id, title, type, duration_sec, order_index)), companies!inner(slug, name)'
    )
    .eq('slug', slug)
    .eq('is_public_for_sale', true)
    .eq('status', 'published')
    .eq('companies.slug', companySlug)
    .maybeSingle()

  if (!trail) notFound()

  const t = trail as unknown as TrailWithExtras

  const { data: brandRow } = await admin
    .from('brand_configs')
    .select('platform_name, logo_url, primary_color, secondary_color')
    .eq('company_id', t.company_id)
    .maybeSingle()
  const brand = brandRow ?? DEFAULT_BRAND

  const modules = [...(t.modules ?? [])].sort((a, b) => a.order_index - b.order_index)
  const totalPills = modules.reduce((sum, m) => sum + (m.pills?.length ?? 0), 0)
  const totalMinutes =
    modules.reduce(
      (sum, m) => sum + (m.pills ?? []).reduce((s, p) => s + (p.type === 'video' ? (p.duration_sec ?? 0) : 0), 0),
      0
    ) / 60
  const durationLabel = formatDuration(totalMinutes)
  const priceLabel = t.price_cents ? formatPrice(t.price_cents, t.currency) : '—'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Cabeçalho com a marca da empresa vendedora */}
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
          {brand.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logo_url} alt={brand.platform_name} className="h-8 w-auto object-contain" />
          ) : (
            <span className="font-bold text-lg" style={{ color: brand.primary_color }}>
              {brand.platform_name}
            </span>
          )}
        </div>
      </header>

      {/* Hero */}
      <div style={{ background: `linear-gradient(135deg, ${brand.primary_color}, ${brand.secondary_color})` }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid lg:grid-cols-[1fr_380px] gap-10 items-center">
          <div className="text-white">
            <p className="text-sm font-medium text-white/80">{t.companies.name}</p>
            <h1 className="text-3xl sm:text-4xl font-bold mt-2 leading-tight">{t.title}</h1>
            {t.description && (
              <p className="mt-4 text-white/90 text-base sm:text-lg leading-relaxed max-w-xl">
                {t.description.split('\n')[0]}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/90">
              <span>📚 {modules.length} módulo{modules.length !== 1 ? 's' : ''}</span>
              <span>🎯 {totalPills} aula{totalPills !== 1 ? 's' : ''}</span>
              {durationLabel && <span>⏱️ {durationLabel} de conteúdo</span>}
              <span>🏆 Certificado incluso</span>
            </div>

            {/* CTA rápido — visível só no mobile, já que o card fixo de compra some pra baixo do conteúdo */}
            <div className="mt-8 lg:hidden">
              <BuyButton slug={slug} label={`Comprar agora — ${priceLabel}`} />
            </div>
          </div>

          {t.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={t.cover_url}
              alt={t.title}
              className="w-full h-56 lg:h-64 object-cover rounded-2xl shadow-xl"
            />
          )}
        </div>
      </div>

      {/* Corpo: descrição/conteúdo programático + card de compra fixo */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid lg:grid-cols-[1fr_380px] gap-10">
        <div className="space-y-10 min-w-0">
          {t.description && (
            <section>
              <h2 className="text-xl font-bold text-gray-900 mb-3">Sobre o curso</h2>
              <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">{t.description}</p>
            </section>
          )}

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-4">O que você recebe</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                ['♾️', 'Acesso vitalício ao conteúdo'],
                ['🏆', 'Certificado de conclusão'],
                ['📱', 'Assista de qualquer dispositivo'],
                ['🔒', 'Pagamento seguro'],
              ].map(([icon, text]) => (
                <div key={text} className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3">
                  <span className="text-xl">{icon}</span>
                  <span className="text-sm text-gray-700 font-medium">{text}</span>
                </div>
              ))}
            </div>
          </section>

          {modules.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Conteúdo programático</h2>
              <p className="text-sm text-gray-500 mb-4">
                {modules.length} módulo{modules.length !== 1 ? 's' : ''} · {totalPills} aula{totalPills !== 1 ? 's' : ''}
                {durationLabel ? ` · ${durationLabel}` : ''}
              </p>
              <div className="space-y-3">
                {modules.map((m, i) => {
                  const pills = [...(m.pills ?? [])].sort((a, b) => a.order_index - b.order_index)
                  return (
                    <div key={m.id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                      <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-gray-800">
                          Módulo {i + 1} — {m.title}
                        </p>
                        <span className="text-xs text-gray-400 shrink-0">
                          {pills.length} aula{pills.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <ul>
                        {pills.map((p) => (
                          <li
                            key={p.id}
                            className="px-4 py-2.5 flex items-center gap-2.5 text-sm text-gray-600 border-t border-gray-50 first:border-t-0"
                          >
                            <span>{PILL_ICON[p.type] ?? '📄'}</span>
                            <span className="flex-1">{p.title}</span>
                            {p.type === 'video' && p.duration_sec && (
                              <span className="text-xs text-gray-400 shrink-0">
                                {Math.round(p.duration_sec / 60)} min
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        {/* Card de compra */}
        <aside>
          <div className="lg:sticky lg:top-6 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
            <div>
              <p className="text-sm text-gray-500">Acesso vitalício</p>
              <p className="text-4xl font-bold text-gray-900 mt-1">{priceLabel}</p>
            </div>

            <BuyButton slug={slug} />

            <ul className="space-y-2 text-sm text-gray-600 pt-2 border-t border-gray-100">
              <li className="flex items-center gap-2">✅ Acesso imediato após confirmação do pagamento</li>
              <li className="flex items-center gap-2">✅ Certificado ao concluir</li>
              <li className="flex items-center gap-2">✅ Pix, boleto ou cartão</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
