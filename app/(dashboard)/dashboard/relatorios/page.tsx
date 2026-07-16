import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { ExportCSVButton } from '@/components/dashboard/ExportCSVButton'

type TrailRow = { id: string; title: string; status: string; modules: { pills: { id: string }[] }[] }

function ProgressBar({ pct }: { pct: number }) {
  const color = pct >= 80 ? 'bg-green-500' : pct >= 40 ? 'bg-amber-400' : 'bg-red-400'
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-medium ${pct >= 80 ? 'text-green-700' : pct >= 40 ? 'text-amber-600' : 'text-red-500'}`}>
        {pct}%
      </span>
    </div>
  )
}

export default async function RelatoriosPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()
  const companyId = user!.company_id

  const { data: collaborators } = await supabase
    .from('users')
    .select('id, full_name')
    .eq('company_id', companyId)
    .eq('role', 'collaborator')

  const { data: trails } = await supabase
    .from('trails')
    .select('id, title, status, modules(pills(id))')
    .eq('company_id', companyId)

  const trailList = (trails ?? []) as TrailRow[]
  const trailIds = trailList.map((t) => t.id)

  // Exclui clientes externos (Evolui Store) das metricas internas de engajamento da equipe
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('id, user_id, trail_id, status, users!inner(role)')
    .in('trail_id', trailIds.length ? trailIds : ['none'])
    .eq('users.role', 'collaborator')

  const enrList = enrollments ?? []
  const enrIds = enrList.map((e) => e.id)

  const { data: progress } = await supabase
    .from('progress')
    .select('enrollment_id, completed')
    .in('enrollment_id', enrIds.length ? enrIds : ['none'])

  const { data: certificates } = await supabase
    .from('certificates')
    .select('user_id')

  const progRows = progress ?? []
  const certRows = certificates ?? []

  const pillsOfTrail = (trailId: string) => {
    const t = trailList.find((x) => x.id === trailId)
    return (t?.modules ?? []).reduce((s, m) => s + (m.pills?.length ?? 0), 0)
  }
  const doneOfEnrollment = (enrollmentId: string) =>
    progRows.filter((p) => p.enrollment_id === enrollmentId && p.completed).length

  const collabStats = (collaborators ?? [])
    .map((c) => {
      const myEnr = enrList.filter((e) => e.user_id === c.id)
      let pctSum = 0
      let completedTrails = 0
      for (const e of myEnr) {
        const total = pillsOfTrail(e.trail_id)
        const done = doneOfEnrollment(e.id)
        pctSum += total === 0 ? 0 : (done / total) * 100
        if (total > 0 && done === total) completedTrails++
      }
      return {
        name: c.full_name,
        trails: myEnr.length,
        completed: completedTrails,
        avg: myEnr.length ? Math.round(pctSum / myEnr.length) : 0,
        certs: certRows.filter((cert) => cert.user_id === c.id).length,
      }
    })
    .sort((a, b) => b.avg - a.avg)

  const trailStats = trailList
    .map((t) => {
      const enr = enrList.filter((e) => e.trail_id === t.id)
      const total = pillsOfTrail(t.id)
      let pctSum = 0
      let completed = 0
      for (const e of enr) {
        const done = doneOfEnrollment(e.id)
        pctSum += total === 0 ? 0 : (done / total) * 100
        if (total > 0 && done === total) completed++
      }
      return {
        title: t.title,
        status: t.status,
        enrolled: enr.length,
        completed,
        avg: enr.length ? Math.round(pctSum / enr.length) : 0,
      }
    })
    .sort((a, b) => b.enrolled - a.enrolled)

  const totalCollaborators = collaborators?.length ?? 0
  const publishedTrails = trailList.filter((t) => t.status === 'published').length
  const totalCompletions = trailStats.reduce((s, t) => s + t.completed, 0)
  const totalCerts = certRows.length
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
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Metric label="Colaboradores" value={totalCollaborators} />
        <Metric label="Trilhas publicadas" value={publishedTrails} />
        <Metric label="Conclusões" value={totalCompletions} />
        <Metric label="Certificados" value={totalCerts} />
        <Metric label="Progresso médio" value={`${overallAvg}%`} highlight={overallAvg >= 70} />
      </div>

      {/* Por colaborador */}
      <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-3">Por colaborador</h2>
      {collabStats.length === 0 ? (
        <EmptyCard text="Nenhum colaborador cadastrado." />
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Colaborador</th>
                <th className="text-center font-medium px-5 py-3">Trilhas</th>
                <th className="text-center font-medium px-5 py-3">Concluídas</th>
                <th className="text-center font-medium px-5 py-3">Certificados</th>
                <th className="text-left font-medium px-5 py-3">Progresso médio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {collabStats.map((c, i) => (
                <tr key={i}>
                  <td className="px-5 py-3 font-medium text-gray-900">{c.name}</td>
                  <td className="px-5 py-3 text-center text-gray-600">{c.trails}</td>
                  <td className="px-5 py-3 text-center text-gray-600">{c.completed}</td>
                  <td className="px-5 py-3 text-center">
                    {c.certs > 0 ? (
                      <span className="text-xs font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                        🏆 {c.certs}
                      </span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <ProgressBar pct={c.avg} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Por trilha */}
      <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-3">Por trilha</h2>
      {trailStats.length === 0 ? (
        <EmptyCard text="Nenhuma trilha criada." />
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Trilha</th>
                <th className="text-center font-medium px-5 py-3">Matriculados</th>
                <th className="text-center font-medium px-5 py-3">Concluíram</th>
                <th className="text-left font-medium px-5 py-3">Progresso médio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {trailStats.map((t, i) => (
                <tr key={i} className={t.status !== 'published' ? 'opacity-50' : ''}>
                  <td className="px-5 py-3">
                    <span className="font-medium text-gray-900">{t.title}</span>
                    {t.status === 'draft' && (
                      <span className="ml-2 text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">rascunho</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-center text-gray-600">{t.enrolled}</td>
                  <td className="px-5 py-3 text-center text-gray-600">{t.completed}</td>
                  <td className="px-5 py-3">
                    <ProgressBar pct={t.avg} />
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

function Metric({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-3xl font-bold mt-2 ${highlight ? 'text-green-600' : 'text-gray-900'}`}>{value}</p>
    </div>
  )
}

function EmptyCard({ text }: { text: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
      <p className="text-gray-500 text-sm">{text}</p>
    </div>
  )
}
