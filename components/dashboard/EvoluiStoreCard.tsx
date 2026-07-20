'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { slugify, slugifyLive } from '@/lib/utils'

export function EvoluiStoreCard({
  trailId,
  trailTitle,
  companySlug,
  trailStatus,
  initialIsPublicForSale,
  initialPriceCents,
  initialSlug,
}: {
  trailId: string
  trailTitle: string
  companySlug: string
  trailStatus: string
  initialIsPublicForSale: boolean
  initialPriceCents: number | null
  initialSlug: string | null
}) {
  const router = useRouter()
  const toast = useToast()
  const isPublished = trailStatus === 'published'
  const [isPublicForSale, setIsPublicForSale] = useState(initialIsPublicForSale)
  const [price, setPrice] = useState(initialPriceCents ? (initialPriceCents / 100).toFixed(2) : '')
  const [slug, setSlug] = useState(initialSlug ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleToggle() {
    const next = !isPublicForSale
    setIsPublicForSale(next)
    // Pré-preenche o slug a partir do título só se ainda não houver um —
    // preserva um slug já salvo/divulgado mesmo que o título mude depois.
    if (next && !slug) {
      setSlug(slugify(trailTitle))
    }
  }

  async function handleSave() {
    setLoading(true)
    setError(null)

    const priceCents = Math.round(parseFloat(price.replace(',', '.')) * 100)

    const res = await fetch(`/api/trilhas/${trailId}/store`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublicForSale, priceCents: isNaN(priceCents) ? null : priceCents, slug }),
    })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Erro ao salvar.')
      setLoading(false)
      return
    }

    if (data.slug) setSlug(data.slug)
    toast('Configuração da Evolui Store salva!', 'success')
    setLoading(false)
    router.refresh()
  }

  const storeUrl =
    typeof window !== 'undefined' && slug && companySlug
      ? `${window.location.origin}/${companySlug}/cursos/${slug}`
      : ''

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 mt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900">🛍️ Evolui Store</h2>
          <p className="text-sm text-gray-500 mt-0.5">Venda o acesso a esta trilha para o público externo.</p>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          disabled={!isPublished}
          title={!isPublished ? 'Publique a trilha para poder vendê-la na Evolui Store.' : undefined}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
            isPublicForSale ? 'bg-indigo-600' : 'bg-gray-200'
          } ${!isPublished ? 'opacity-40 cursor-not-allowed' : ''}`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              isPublicForSale ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {!isPublished && (
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
          ⚠ Publique a trilha para poder vendê-la na Evolui Store.
        </p>
      )}

      {isPublicForSale && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Preço (R$)</label>
              <input
                type="text"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="97.00"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Endereço (slug)</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(slugifyLive(e.target.value))}
                onBlur={() => setSlug((s) => s.replace(/^-+|-+$/g, ''))}
                placeholder="minha-trilha"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          {storeUrl && (
            <p className="text-xs text-gray-500">
              Link público: <span className="text-indigo-600">{storeUrl}</span>
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2 mt-3">
          {error}
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={loading}
        className="mt-4 bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-colors disabled:opacity-50"
      >
        {loading ? 'Salvando...' : 'Salvar'}
      </button>
    </div>
  )
}
