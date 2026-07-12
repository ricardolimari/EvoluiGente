import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import type { Enrollment, Trail, Module, Pill } from '@/lib/types'

type TrailWithContent = Trail & { modules: (Module & { pills: Pick<Pill, 'id'>[] })[] }
type EnrollmentWithTrail = Enrollment & { trails: TrailWithContent }

export default async function CollaboratorHome() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Matrículas do colaborador, com a trilha e a contagem de pílulas
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('*, trails(*, modules(pills(id)))')
    .eq('user_id', user!.id)
    .order('order_index', { foreignTable: 'trails', ascending: true })
    .order('created_at', { foreignTable: 'trails', ascending: false })

  const list = (enrollments ?? []) as EnrollmentWithTrail[]

  // Progresso de todas as matrículas de uma vez
  const enrollmentIds = list.map((e) => e.id)
  const { data: progressRows } = await supabase
    .from('progress')
    .select('enrollment_id, completed')
    .in('enrollment_id', enrollmentIds.length ? enrollmentIds : ['none'])

  function countCompleted(enrollmentId: string) {
    return (progressRows ?? []).filter(
      (p) => p.enrollment_id === enrollmentId && p.completed
    ).length
  }

  function countTotalPills(trail: TrailWithContent) {
    return (trail.modules ?? []).reduce((sum, m) => sum + (m.pills?.length ?? 0), 0)
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Olá, {user?.full_name.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 mt-1">Seus treinamentos atribuídos.</p>
        </div>
        <a
          href="/perfil"
          className="flex-shrink-0 flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-full px-3 py-1.5 hover:bg-amber-100 transition-colors"
        >
          <span>⚡</span>
          <span className="text-sm font-bold text-amber-700">{user?.xp ?? 0} XP</span>
        </a>
      </div>

      {list.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center mt-6">
          <p className="text-gray-500">Nenhum treinamento atribuído ainda.</p>
        </div>
      )}

      <div className="space-y-4 mt-6">
        {list.map((enrollment) => {
          const trail = enrollment.trails
          const total = countTotalPills(trail)
          const done = countCompleted(enrollment.id)
          const pct = total === 0 ? 0 : Math.round((done / total) * 100)

          return (
            <Link
              key={enrollment.id}
              href={`/trilha/${trail.id}`}
              className="block bg-white rounded-xl border border-gray-100 p-5 hover:border-indigo-200 hover:shadow-sm transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-gray-900">{trail.title}</h3>
                {pct === 100 && (
                  <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700 whitespace-nowrap">
                    Concluída
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                {trail.description || 'Sem descrição'}
              </p>

              {/* Barra de progresso */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                  <span>{done} de {total} pílulas</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-primary)] rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
