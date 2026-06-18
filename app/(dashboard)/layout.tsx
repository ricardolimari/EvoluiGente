import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getBrandConfig } from '@/lib/brand'
import { Sidebar } from '@/components/dashboard/Sidebar'
import { LogoutButton } from '@/components/dashboard/LogoutButton'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  // Proteção: só gestor/admin acessam a área do dashboard
  if (!user) redirect('/login')
  if (user.role === 'collaborator') redirect('/home')

  const brand = await getBrandConfig(user.company_id)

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
        {/* Header (deixa espaço à esquerda no mobile para o botão de menu) */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-end px-4 sm:px-6 pl-16 md:pl-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">{user.full_name}</p>
              <p className="text-xs text-gray-500">
                {user.role === 'admin' ? 'Administrador' : 'Gestor'}
              </p>
            </div>
            <div
              className="h-9 w-9 rounded-full flex items-center justify-center text-sm font-medium text-white shrink-0"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              {user.full_name.charAt(0).toUpperCase()}
            </div>
            <LogoutButton />
          </div>
        </header>

        {/* Conteúdo da página */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
