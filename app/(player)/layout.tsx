import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getBrandConfig, DEFAULT_BRAND } from '@/lib/brand'
import { createClient } from '@/lib/supabase/server'
import { ImpersonationBanner } from '@/components/ImpersonationBanner'
import { PlayerHeaderNav } from '@/components/player/PlayerHeaderNav'
import { SuggestionButton } from '@/components/SuggestionButton'

export default async function PlayerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  // Proteção: área exclusiva do colaborador
  if (!user) redirect('/login')
  if (user.role === 'admin') redirect('/admin')
  if (user.role === 'manager') redirect('/dashboard')

  // Cliente externo não tem company_id fixo — a marca exibida é a da
  // empresa dona da trilha que ele comprou mais recentemente
  let brand = DEFAULT_BRAND
  if (user.role === 'external') {
    const supabase = await createClient()
    const { data: purchase } = await supabase
      .from('external_purchases')
      .select('company_id')
      .eq('status', 'paid')
      .order('paid_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (purchase?.company_id) brand = await getBrandConfig(purchase.company_id)
  } else {
    brand = await getBrandConfig(user.company_id!)
  }

  return (
    <div
      className="min-h-screen bg-gray-50"
      style={{
        ['--color-primary' as string]: brand.primary_color,
        ['--color-secondary' as string]: brand.secondary_color,
      }}
    >
      <ImpersonationBanner />
      <header className="h-16 bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto h-full flex items-center justify-between gap-3 px-4">
          {brand.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={brand.logo_url}
              alt={brand.platform_name}
              className="h-7 sm:h-8 w-auto max-w-[110px] sm:max-w-[160px] object-contain flex-shrink-0"
            />
          ) : (
            <span
              className="text-base sm:text-lg font-bold truncate"
              style={{ color: 'var(--color-primary)' }}
            >
              {brand.platform_name}
            </span>
          )}
          <PlayerHeaderNav userName={user.full_name} />
        </div>
      </header>
      {/* Faixa de acento com a cor secundária da marca */}
      <div className="h-1" style={{ backgroundColor: 'var(--color-secondary)' }} />

      <main className="max-w-3xl mx-auto px-4 py-8">{children}</main>

      {/* Sugestão de melhoria é exclusiva de colaborador interno, não de aluno externo */}
      {user.role === 'collaborator' && <SuggestionButton />}
    </div>
  )
}
