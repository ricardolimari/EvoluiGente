import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getBrandConfig } from '@/lib/brand'
import { ImpersonationBanner } from '@/components/ImpersonationBanner'
import { PlayerHeaderNav } from '@/components/player/PlayerHeaderNav'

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

  const brand = await getBrandConfig(user.company_id)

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
    </div>
  )
}
