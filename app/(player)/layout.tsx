import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getBrandConfig } from '@/lib/brand'
import { LogoutButton } from '@/components/dashboard/LogoutButton'
import { ImpersonationBanner } from '@/components/ImpersonationBanner'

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
        <div className="max-w-3xl mx-auto h-full flex items-center justify-between px-4">
          {brand.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logo_url} alt={brand.platform_name} className="h-8 w-auto max-w-[160px] object-contain" />
          ) : (
            <span className="text-lg font-bold" style={{ color: 'var(--color-primary)' }}>
              {brand.platform_name}
            </span>
          )}
          <div className="flex items-center gap-4">
            <Link href="/home" className="text-sm text-gray-600 hover:text-gray-900">
              Início
            </Link>
            <Link href="/certificados" className="text-sm text-gray-600 hover:text-gray-900">
              Certificados
            </Link>
            <span className="text-sm text-gray-400">|</span>
            <Link href="/perfil" className="text-sm text-gray-600 hover:text-gray-900">
              {user.full_name}
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      {/* Faixa de acento com a cor secundária da marca */}
      <div className="h-1" style={{ backgroundColor: 'var(--color-secondary)' }} />

      <main className="max-w-3xl mx-auto px-4 py-8">{children}</main>
    </div>
  )
}
