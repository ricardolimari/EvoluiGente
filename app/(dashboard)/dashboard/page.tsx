import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'

export default async function DashboardPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()
  const companyId = user!.company_id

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

  const { count: certificatesCount } = await supabase
    .from('certificates')
    .select('id', { count: 'exact', head: true })

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">
        Olá, {user?.full_name.split(' ')[0]} 👋
      </h1>
      <p className="text-gray-500 mt-1">Bem-vindo ao painel de gestão.</p>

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
