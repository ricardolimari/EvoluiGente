import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { InviteCollaboratorButton } from '@/components/dashboard/InviteCollaboratorButton'
import { AssignTrailButton } from '@/components/dashboard/AssignTrailButton'
import { DeleteCollaboratorButton } from '@/components/dashboard/DeleteCollaboratorButton'
import { ImpersonateButton } from '@/components/admin/ImpersonateButton'
import type { User, Trail } from '@/lib/types'

export default async function ColaboradoresPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: collaborators } = await supabase
    .from('users')
    .select('*')
    .eq('company_id', user!.company_id)
    .eq('role', 'collaborator')
    .order('created_at', { ascending: false })

  const { data: trails } = await supabase
    .from('trails')
    .select('id, title, status')
    .eq('company_id', user!.company_id)
    .order('title')

  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('id, user_id, trail_id')

  const { data: company } = await supabase
    .from('companies')
    .select('plan, max_users')
    .eq('id', user!.company_id)
    .single()

  const list = (collaborators ?? []) as User[]
  const trailList = (trails ?? []) as Pick<Trail, 'id' | 'title' | 'status'>[]

  const maxUsers = company?.max_users ?? 0
  const used = list.length
  const atLimit = used >= maxUsers

  function assignedEnrollmentsFor(userId: string) {
    return (enrollments ?? [])
      .filter((e) => e.user_id === userId)
      .map((e) => ({
        id: e.id,
        trail_id: e.trail_id,
        trail_title: trailList.find((t) => t.id === e.trail_id)?.title ?? 'Trilha removida',
      }))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Colaboradores</h1>
          <p className="text-gray-500 mt-1">
            <span className="font-medium text-gray-700">{used} de {maxUsers}</span> colaboradores
            {' · '}plano <span className="capitalize">{company?.plan}</span>
          </p>
        </div>
        <InviteCollaboratorButton atLimit={atLimit} maxUsers={maxUsers} />
      </div>

      {atLimit && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg px-4 py-3 mb-4 flex items-center justify-between gap-4">
          <span>
            Você atingiu o limite de {maxUsers} colaboradores do plano {company?.plan}.
          </span>
          <a href="/dashboard/plano" className="font-medium underline whitespace-nowrap">
            Ver planos
          </a>
        </div>
      )}

      {list.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
          <p className="text-gray-500">Nenhum colaborador cadastrado ainda.</p>
          <p className="text-gray-400 text-sm mt-1">
            Clique em &quot;Cadastrar Colaborador&quot; para começar.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Nome</th>
                <th className="text-left font-medium px-5 py-3">E-mail</th>
                <th className="text-left font-medium px-5 py-3">Trilhas</th>
                <th className="text-right font-medium px-5 py-3">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {list.map((c) => {
                const enrolled = assignedEnrollmentsFor(c.id)
                return (
                  <tr key={c.id}>
                    <td className="px-5 py-3 font-medium text-gray-900">{c.full_name}</td>
                    <td className="px-5 py-3 text-gray-600">{c.email}</td>
                    <td className="px-5 py-3 text-gray-600">{enrolled.length}</td>
                    <td className="px-5 py-3 text-right flex items-center justify-end gap-1">
                      <ImpersonateButton email={c.email} name={c.full_name} />
                      <AssignTrailButton
                        collaboratorId={c.id}
                        collaboratorName={c.full_name}
                        trails={trailList}
                        assignedEnrollments={enrolled}
                      />
                      <DeleteCollaboratorButton
                        collaboratorId={c.id}
                        collaboratorName={c.full_name}
                      />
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
