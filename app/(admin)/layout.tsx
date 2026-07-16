import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { LogoutButton } from '@/components/dashboard/LogoutButton'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  // Proteção: área exclusiva do super admin
  if (!user) redirect('/login')
  if (user.role === 'manager') redirect('/dashboard')
  if (user.role === 'collaborator' || user.role === 'external') redirect('/home')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="h-16 bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="EvoluiGente" className="h-7 w-auto" />
            <span className="text-sm font-semibold text-indigo-600">Admin</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/admin/faturamento-externo" className="text-sm text-gray-600 hover:text-gray-900">
              Faturamento Evolui Store
            </Link>
            <span className="text-sm text-gray-600">{user.full_name}</span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
    </div>
  )
}
