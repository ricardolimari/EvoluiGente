import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { ImpersonateButton } from '@/components/admin/ImpersonateButton'

const PLAN_LABEL: Record<string, string> = {
  starter: 'Starter', growth: 'Growth', pro: 'Pro', enterprise: 'Enterprise',
}
const PLAN_COLOR: Record<string, string> = {
  starter: 'bg-gray-100 text-gray-600',
  growth: 'bg-blue-100 text-blue-700',
  pro: 'bg-indigo-100 text-indigo-700',
  enterprise: 'bg-purple-100 text-purple-700',
}
const ROLE_LABEL: Record<string, string> = {
  admin: 'Super Admin', manager: 'Gestor', collaborator: 'Colaborador',
}
const ROLE_COLOR: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  collaborator: 'bg-gray-100 text-gray-600',
}

export default async function EmpresaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const admin = createAdminClient()

  const { data: company } = await admin
    .from('companies')
    .select('*')
    .eq('id', id)
    .single()

  if (!company) notFound()

  const [{ data: users }, { data: trails }] = await Promise.all([
    admin.from('users').select('id, full_name, email, role, active, created_at').eq('company_id', id).order('role').order('full_name'),
    admin.from('trails').select('id, title, status, created_at').eq('company_id', id).order('created_at', { ascending: false }),
  ])

  const trailIds = (trails ?? []).map((t: { id: string }) => t.id)

  const [{ data: enrollments }, { data: certificates }] = await Promise.all([
    admin.from('enrollments').select('id').in('trail_id', trailIds.length ? trailIds : ['none']),
    admin.from('certificates').select('id').in('trail_id', trailIds.length ? trailIds : ['none']),
  ])

  const userList  = users ?? []
  const trailList = (trails ?? []) as { id: string; title: string; status: string; created_at: string }[]
  const managers    = userList.filter((u) => u.role === 'manager')
  const collaborators = userList.filter((u) => u.role === 'collaborator')

  const enrollmentCount   = enrollments?.length ?? 0
  const certificateCount  = certificates?.length ?? 0
  const publishedTrails   = trailList.filter((t) => t.status === 'published').length
  const draftTrails       = trailList.filter((t) => t.status === 'draft').length

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/admin" className="hover:text-gray-900 transition-colors">Empresas</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">{company.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{company.name}</h1>
          <p className="text-gray-500 text-sm mt-1">Slug: {company.slug}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${PLAN_COLOR[company.plan] ?? 'bg-gray-100 text-gray-600'}`}>
            {PLAN_LABEL[company.plan] ?? company.plan}
          </span>
          {company.active ? (
            <span className="text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">Ativa</span>
          ) : (
            <span className="text-xs font-medium text-red-600 bg-red-100 px-2.5 py-1 rounded-full">Inativa</span>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Gestores',       value: managers.length },
          { label: 'Colaboradores',  value: collaborators.length },
          { label: 'Trilhas ativas', value: publishedTrails },
          { label: 'Matrículas',     value: enrollmentCount },
          { label: 'Certificados',   value: certificateCount },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Usuários */}
      <div>
        <h2 className="text-base font-semibold text-gray-900 mb-3">
          Usuários ({userList.length} / {company.max_users})
        </h2>
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Nome</th>
                <th className="text-left font-medium px-5 py-3">E-mail</th>
                <th className="text-left font-medium px-5 py-3">Perfil</th>
                <th className="text-left font-medium px-5 py-3">Status</th>
                <th className="text-right font-medium px-5 py-3">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {userList.map((u) => (
                <tr key={u.id} className={u.active ? '' : 'opacity-50'}>
                  <td className="px-5 py-3 font-medium text-gray-900">{u.full_name}</td>
                  <td className="px-5 py-3 text-gray-600 font-mono text-xs">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${ROLE_COLOR[u.role] ?? 'bg-gray-100 text-gray-600'}`}>
                      {ROLE_LABEL[u.role] ?? u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    {u.active ? (
                      <span className="text-xs text-green-700">Ativo</span>
                    ) : (
                      <span className="text-xs text-red-500">Inativo</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {(u.role === 'manager' || u.role === 'collaborator') && (
                      <ImpersonateButton email={u.email} name={u.full_name} />
                    )}
                  </td>
                </tr>
              ))}
              {userList.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-gray-400 text-sm">
                    Nenhum usuário cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trilhas */}
      {trailList.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-3">
            Trilhas ({publishedTrails} publicadas · {draftTrails} rascunhos)
          </h2>
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="text-left font-medium px-5 py-3">Título</th>
                  <th className="text-left font-medium px-5 py-3">Status</th>
                  <th className="text-left font-medium px-5 py-3">Criada em</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {trailList.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-3 font-medium text-gray-900">{t.title}</td>
                    <td className="px-5 py-3">
                      {t.status === 'published' ? (
                        <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-1 rounded-full">Publicada</span>
                      ) : t.status === 'draft' ? (
                        <span className="text-xs font-medium text-gray-600 bg-gray-100 px-2 py-1 rounded-full">Rascunho</span>
                      ) : (
                        <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded-full">Arquivada</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {new Date(t.created_at).toLocaleDateString('pt-BR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Info de criação */}
      <p className="text-xs text-gray-400">
        Empresa criada em {new Date(company.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
      </p>
    </div>
  )
}
