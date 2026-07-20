import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import { CreateCompanyButton } from '@/components/admin/CreateCompanyButton'
import { EditCompanyButton } from '@/components/admin/EditCompanyButton'
import { DeleteCompanyButton } from '@/components/admin/DeleteCompanyButton'

const PLAN_LABEL: Record<string, string> = {
  starter: 'Starter',
  growth: 'Growth',
  pro: 'Pro',
  enterprise: 'Enterprise',
}

const PLAN_COLOR: Record<string, string> = {
  starter: 'bg-gray-100 text-gray-600',
  growth: 'bg-blue-100 text-blue-700',
  pro: 'bg-indigo-100 text-indigo-700',
  enterprise: 'bg-purple-100 text-purple-700',
}

export default async function AdminPage() {
  const admin = createAdminClient()

  // Todas as empresas
  const { data: companies } = await admin
    .from('companies')
    .select('id, name, slug, plan, max_users, active, created_at')
    .order('created_at', { ascending: false })

  // Contagem de colaboradores por empresa — agregada via SQL (função
  // collaborator_counts), em vez de trazer todos os colaboradores de
  // todas as empresas pro servidor só para contar em JS.
  const { data: counts } = await admin.rpc('collaborator_counts')
  const countsByCompany = new Map(
    ((counts ?? []) as { company_id: string; count: number }[]).map((c) => [c.company_id, Number(c.count)])
  )

  function collaboratorCount(companyId: string) {
    return countsByCompany.get(companyId) ?? 0
  }

  const list = companies ?? []

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Empresas</h1>
          <p className="text-gray-500 mt-1">{list.length} empresa{list.length !== 1 ? 's' : ''} cadastrada{list.length !== 1 ? 's' : ''}</p>
        </div>
        <CreateCompanyButton />
      </div>

      {list.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
          <p className="text-gray-500">Nenhuma empresa cadastrada ainda.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Empresa</th>
                <th className="text-left font-medium px-5 py-3">Plano</th>
                <th className="text-left font-medium px-5 py-3">Colaboradores</th>
                <th className="text-left font-medium px-5 py-3">Status</th>
                <th className="text-left font-medium px-5 py-3">Criada em</th>
                <th className="text-right font-medium px-5 py-3">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {list.map((c) => {
                const count = collaboratorCount(c.id)
                const pct = c.max_users > 0 ? Math.min(100, Math.round((count / c.max_users) * 100)) : 0
                const atLimit = count >= c.max_users
                return (
                  <tr key={c.id} className={c.active ? '' : 'opacity-50'}>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/empresa/${c.id}`}
                        className="font-medium text-gray-900 hover:text-indigo-600 transition-colors"
                      >
                        {c.name}
                      </Link>
                      <p className="text-xs text-gray-400">{c.slug}</p>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${PLAN_COLOR[c.plan] ?? 'bg-gray-100 text-gray-600'}`}>
                        {PLAN_LABEL[c.plan] ?? c.plan}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className={atLimit ? 'text-amber-600 font-medium' : 'text-gray-700'}>
                          {count} / {c.max_users}
                        </span>
                        <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${atLimit ? 'bg-amber-400' : 'bg-indigo-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {c.active ? (
                        <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-1 rounded-full">Ativa</span>
                      ) : (
                        <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-1 rounded-full">Inativa</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {new Date(c.created_at).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <EditCompanyButton company={c} />
                        <DeleteCompanyButton companyId={c.id} companyName={c.name} />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
