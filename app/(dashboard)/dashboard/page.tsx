import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { getBrandConfig } from '@/lib/brand'

export default async function DashboardPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()
  const companyId = user!.company_id!

  // Contagens simples para os cards
  const { count: collaboratorsCount } = await supabase
    .from('users')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId)
    .eq('role', 'collaborator')

  const { count: trailsCount } = await supabase
    .from('trails')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId)
    .eq('status', 'published')

  const { count: totalTrailsCount } = await supabase
    .from('trails')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId)

  const { count: certificatesCount } = await supabase
    .from('certificates')
    .select('id', { count: 'exact', head: true })

  // Guia de primeiros passos
  const brand = await getBrandConfig(companyId)
  const steps = [
    {
      done: !!brand.logo_url,
      label: 'Personalize a marca (logo e cores)',
      href: '/dashboard/configuracoes',
    },
    {
      done: (totalTrailsCount ?? 0) > 0,
      label: 'Crie sua primeira trilha de treinamento',
      href: '/dashboard/trilhas',
    },
    {
      done: (collaboratorsCount ?? 0) > 0,
      label: 'Cadastre seu primeiro colaborador',
      href: '/dashboard/colaboradores',
    },
  ]
  const allDone = steps.every((s) => s.done)

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">
        Olá, {user?.full_name.split(' ')[0]} 👋
      </h1>
      <p className="text-gray-500 mt-1">Bem-vindo ao painel de gestão.</p>

      {/* Guia de primeiros passos (some quando tudo concluído) */}
      {!allDone && (
        <div className="mt-6 bg-white rounded-xl border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900">🚀 Primeiros passos</h2>
          <p className="text-sm text-gray-500 mt-1">
            Configure sua plataforma em 3 passos rápidos.
          </p>
          <ul className="mt-4 space-y-2">
            {steps.map((step) => (
              <li key={step.href}>
                <Link
                  href={step.href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <span
                    className={
                      step.done
                        ? 'text-green-600'
                        : 'text-gray-300'
                    }
                  >
                    {step.done ? '✓' : '○'}
                  </span>
                  <span className={step.done ? 'text-gray-400 line-through' : 'text-gray-800'}>
                    {step.label}
                  </span>
                  {!step.done && <span className="ml-auto text-xs text-[var(--color-primary)]">Configurar →</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <p className="text-sm text-gray-500">Colaboradores</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{collaboratorsCount ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <p className="text-sm text-gray-500">Trilhas publicadas</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{trailsCount ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <p className="text-sm text-gray-500">Certificados emitidos</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{certificatesCount ?? 0}</p>
        </div>
      </div>

      {/* Atalhos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
        <Link
          href="/dashboard/trilhas"
          className="bg-white rounded-xl border border-gray-100 p-6 hover:border-gray-200 hover:shadow-sm transition-all"
        >
          <p className="font-semibold text-gray-900">📚 Gerenciar trilhas</p>
          <p className="text-sm text-gray-500 mt-1">Crie e publique treinamentos.</p>
        </Link>
        <Link
          href="/dashboard/relatorios"
          className="bg-white rounded-xl border border-gray-100 p-6 hover:border-gray-200 hover:shadow-sm transition-all"
        >
          <p className="font-semibold text-gray-900">📊 Ver relatórios</p>
          <p className="text-sm text-gray-500 mt-1">Acompanhe o progresso da equipe.</p>
        </Link>
      </div>
    </div>
  )
}
