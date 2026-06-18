import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { ExportCSVButton } from '@/components/dashboard/ExportCSVButton'

type TrailRow = { id: string; title: string; status: string; modules: { pills: { id: string }[] }[] }

export default async function RelatoriosPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()
  const companyId = user!.company_id

  // Colaboradores da empresa
  const { data: collaborators } = await supabase
    .from('users')
    .select('id, full_name')
    .eq('company_id', companyId)
    .eq('role', 'collaborator')

  // Trilhas com contagem de pílulas
  const { data: trails } = await supabase
    .from('trails')
    .select('id, title, status, modules(pills(id))')
    .eq('company_id', companyId)

  const trailList = (trails ?? []) as TrailRow[]
  const trailIds = trailList.map((t) => t.id)

  // Matrículas da empresa
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('id, user_id, trail_id')
    .in('trail_id', trailIds.length ? trailIds : ['none'])

  const enrList = enrollments ?? []
  const enrIds = enrList.map((e) => e.id)

  // Progresso concluído por matrícula
  const { data: progress } = await supabase
    .from('progress')
    .select('enrollment_id, completed')
    .in('enrollment_id', enrIds.length ? enrIds : ['none'])

  const progRows = progress ?? []

  // Helpers
  const pillsOfTrail = (trailId: string) => {
    const t = trailList.find((x) => x.id === trailId)
    return (t?.modules ?? []).reduce((s, m) => s + (m.pills?.length ?? 0), 0)
  }
  const doneOfEnrollment = (enrollmentId: string) =>
    progRows.filter((p) => p.enrollment_id === enrollmentId && p.completed).length

  // Por colaborador
  const collabStats = (collaborators ?? []).map((c) => {
    const myEnr = enrList.filter((e) => e.user_id === c.id)
    let pctSum = 0
    let completedTrails = 0
    for (const e of myEnr) {
      const total = pillsOfTrail(e.trail_id)
      const done = doneOfEnrollment(e.id)
      const pct = total === 0 ? 0 : (done / total) * 100
      pctSum += pct
      if (total > 0 && done === total) completedTrails++
    }
    const avg = myEnr.length ? Math.round(pctSum / myEnr.length) : 0
    return {
      name: c.full_name,
      trails: myEnr.length,
      completed: completedTrails,
      avg,
    }
  })

  // Por trilha
  const trailStats = trailList.map((t) => {
    const enr = enrList.filter((e) => e.trail_id === t.id)
    const total = pillsOfTrail(t.id)
    let pctSum = 0
    let completed = 0
    for (const e of enr) {
      const done = doneOfEnrollment(e.id)
      const pct = total === 0 ? 0 : (done / total) * 100
      pctSum += pct
      if (total > 0 && done === total) completed++
    }
    const avg = enr.length ? Math.round(pctSum / enr.length) : 0
    return { title: t.title, enrolled: enr.length, completed, avg }
  })

  // Métricas gerais
  const totalCollaborators = collaborators?.length ?? 0
  const publishedTrails = trailList.filter((t) => t.status === 'published').length
  const totalCompletions = trailStats.reduce((s, t) => s + t.completed, 0)
  const overallAvg = collabStats.length
    ? Math.round(collabStats.reduce((s, c) => s + c.avg, 0) / collabStats.length)
    : 0

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
          <p className="text-gray-500 mt-1">Acompanhe o engajamento e a evolução da equipe.</p>
        </div>
        <ExportCSVButton collabStats={collabStats} trailStats={trailStats} />
      </div>

      {/* Métricas gerais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Metric label="Colaboradores" value={totalCollaborators} />
        <Metric label="Trilhas publicadas" value={publishedTrails} />
        <Metric label="Conclusões" value={totalCompletions} />
        <Metric label="Progresso médio" value={`${overallAvg}%`} />
      </div>

      {/* Progresso por colaborador */}
      <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-3">Por colaborador</h2>
      <TableCard
        headers={['Colaborador', 'Trilhas', 'Concluídas', 'Progresso médio']}
        rows={collabStats.map((c) => [c.name, String(c.trails), String(c.completed), `${c.avg}%`])}
        empty="Nenhum colaborador cadastrado."
      />

      {/* Progresso por trilha */}
      <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-3">Por trilha</h2>
      <TableCard
        headers={['Trilha', 'Matriculados', 'Concluíram', 'Progresso médio']}
        rows={trailStats.map((t) => [t.title, String(t.enrolled), String(t.completed), `${t.avg}%`])}
        empty="Nenhuma trilha criada."
      />
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
    </div>
  )
}

function TableCard({
  headers,
  rows,
  empty,
}: {
  headers: string[]
  rows: string[][]
  empty: string
}) {
  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
        <p className="text-gray-500 text-sm">{empty}</p>
      </div>
    )
  }
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-500">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className={`font-medium px-5 py-3 ${i === 0 ? 'text-left' : 'text-center'}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={`px-5 py-3 ${ci === 0 ? 'text-left font-medium text-gray-900' : 'text-center text-gray-600'}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
