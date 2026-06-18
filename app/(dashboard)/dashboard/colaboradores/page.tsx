import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { InviteCollaboratorButton } from '@/components/dashboard/InviteCollaboratorButton'
import { AssignTrailButton } from '@/components/dashboard/AssignTrailButton'
import type { User, Trail } from '@/lib/types'

export default async function ColaboradoresPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Colaboradores da empresa
  const { data: collaborators } = await supabase
    .from('users')
    .select('*')
    .eq('company_id', user!.company_id)
    .eq('role', 'collaborator')
    .order('created_at', { ascending: false })

  // Trilhas da empresa (para o seletor de atribuição)
  const { data: trails } = await supabase
    .from('trails')
    .select('id, title, status')
    .eq('company_id', user!.company_id)
    .order('title')

  // Matrículas existentes (para contar por colaborador)
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('user_id, trail_id')

  const list = (collaborators ?? []) as User[]
  const trailList = (trails ?? []) as Pick<Trail, 'id' | 'title' | 'status'>[]

  function countTrails(userId: string) {
    return (enrollments ?? []).filter((e) => e.user_id === userId).length
  }
  function assignedTrailIds(userId: string) {
    return (enrollments ?? [])
      .filter((e) => e.user_id === userId)
      .map((e) => e.trail_id)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Colaboradores</h1>
          <p className="text-gray-500 mt-1">
            Convide pessoas e atribua trilhas de treinamento.
          </p>
        </div>
        <InviteCollaboratorButton />
      </div>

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
              {list.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3 font-medium text-gray-900">{c.full_name}</td>
                  <td className="px-5 py-3 text-gray-600">{c.email}</td>
                  <td className="px-5 py-3 text-gray-600">{countTrails(c.id)}</td>
                  <td className="px-5 py-3 text-right">
                    <AssignTrailButton
                      collaboratorId={c.id}
                      collaboratorName={c.full_name}
                      trails={trailList}
                      assignedTrailIds={assignedTrailIds(c.id)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
