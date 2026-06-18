'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { label: 'Início', href: '/dashboard', icon: '🏠' },
  { label: 'Trilhas', href: '/dashboard/trilhas', icon: '📚' },
  { label: 'Colaboradores', href: '/dashboard/colaboradores', icon: '👥' },
  { label: 'Relatórios', href: '/dashboard/relatorios', icon: '📊' },
  { label: 'Plano', href: '/dashboard/plano', icon: '💳' },
  { label: 'Configurações', href: '/dashboard/configuracoes', icon: '⚙️' },
]

export function Sidebar({
  platformName,
  logoUrl,
}: {
  platformName: string
  logoUrl: string | null
}) {
  const pathname = usePathname()

  return (
    <aside className="w-60 bg-white border-r border-gray-100 flex flex-col">
      {/* Logo / Nome da plataforma */}
      <div className="h-16 flex items-center px-6 border-b border-gray-100">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={platformName} className="h-8 w-auto max-w-[160px] object-contain" />
        ) : (
          <span className="text-lg font-bold" style={{ color: 'var(--color-primary)' }}>
            {platformName}
          </span>
        )}
      </div>

      {/* Navegação */}
      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname.startsWith(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              style={isActive ? { color: 'var(--color-primary)' } : undefined}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-gray-50'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
