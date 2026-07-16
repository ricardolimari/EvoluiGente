'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { label: 'Início', href: '/dashboard', icon: '🏠' },
  { label: 'Trilhas', href: '/dashboard/trilhas', icon: '📚' },
  { label: 'Colaboradores', href: '/dashboard/colaboradores', icon: '👥' },
  { label: 'Relatórios', href: '/dashboard/relatorios', icon: '📊' },
  { label: 'Plano', href: '/dashboard/plano', icon: '💳' },
  { label: 'Evolui Store', href: '/dashboard/pagamentos', icon: '🛍️' },
  { label: 'Configurações', href: '/dashboard/configuracoes', icon: '⚙️' },
]

function BrandHeader({ platformName, logoUrl }: { platformName: string; logoUrl: string | null }) {
  return logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logoUrl} alt={platformName} className="h-8 w-auto max-w-[160px] object-contain" />
  ) : (
    <span className="text-lg font-bold" style={{ color: 'var(--color-primary)' }}>
      {platformName}
    </span>
  )
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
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
            onClick={onNavigate}
            style={isActive ? { color: 'var(--color-primary)' } : undefined}
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              isActive ? 'bg-gray-50' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            )}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

export function Sidebar({
  platformName,
  logoUrl,
}: {
  platformName: string
  logoUrl: string | null
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Botão hamburguer — só no mobile */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Abrir menu"
        className="md:hidden fixed top-3 left-3 z-40 h-10 w-10 flex items-center justify-center rounded-lg bg-white border border-gray-200 shadow-sm text-gray-700"
      >
        ☰
      </button>

      {/* Sidebar fixa — desktop */}
      <aside className="hidden md:flex w-60 bg-white border-r border-gray-100 flex-col">
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <BrandHeader platformName={platformName} logoUrl={logoUrl} />
        </div>
        <NavLinks />
      </aside>

      {/* Drawer — mobile */}
      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-white flex flex-col shadow-xl">
            <div className="h-16 flex items-center justify-between px-5 border-b border-gray-100">
              <BrandHeader platformName={platformName} logoUrl={logoUrl} />
              <button
                onClick={() => setOpen(false)}
                aria-label="Fechar menu"
                className="text-gray-400 hover:text-gray-700 text-xl"
              >
                ✕
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  )
}
