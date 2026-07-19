import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getBrandConfig } from '@/lib/brand'
import { Sidebar } from '@/components/dashboard/Sidebar'
import { UserMenu } from '@/components/dashboard/UserMenu'
import { ImpersonationBanner } from '@/components/ImpersonationBanner'
import { SuggestionButton } from '@/components/SuggestionButton'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  // Proteção: só gestor/admin acessam a área do dashboard
  if (!user) redirect('/login')
  if (user.role === 'collaborator' || user.role === 'external') redirect('/home')

  const brand = await getBrandConfig(user.company_id!)

  return (
    <div
      className="flex h-screen bg-gray-50"
      style={{
        ['--color-primary' as string]: brand.primary_color,
        ['--color-secondary' as string]: brand.secondary_color,
      }}
    >
      <Sidebar platformName={brand.platform_name} logoUrl={brand.logo_url} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <ImpersonationBanner />
        {/* Header (deixa espaço à esquerda no mobile para o botão de menu) */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-end px-4 sm:px-6 pl-16 md:pl-6">
          <UserMenu
            fullName={user.full_name}
            roleLabel={user.role === 'admin' ? 'Administrador' : 'Gestor'}
          />
        </header>
        {/* Faixa de acento com a cor secundária da marca */}
        <div className="h-1" style={{ backgroundColor: 'var(--color-secondary)' }} />

        {/* Conteúdo da página */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>

      <SuggestionButton />
    </div>
  )
}
