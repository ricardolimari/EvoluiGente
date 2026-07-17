import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { getBrandConfig } from '@/lib/brand'
import { CertificateButton } from '@/components/player/CertificateButton'
import type { Trail, Module, Pill, Enrollment } from '@/lib/types'

type ModuleWithPills = Module & { pills: Pill[] }
type TrailWithContent = Trail & { modules: ModuleWithPills[] }

const PILL_ICON: Record<string, string> = {
  text: '📄', video: '🎬', quiz: '❓', pdf: '📎',
}

const PILL_DEFAULT_MIN: Record<string, number> = {
  text: 10,
  pdf: 20,
  quiz: 5,
}

function calcWorkloadMinutes(mods: ModuleWithPills[]): number {
  let total = 0
  for (const m of mods) {
    for (const p of m.pills) {
      if (p.type === 'video' && p.duration_sec && p.duration_sec > 0) {
        total += Math.ceil(p.duration_sec / 60)
      } else if (p.type === 'text' && p.content_text) {
        const words = p.content_text.trim().split(/\s+/).length
        total += Math.max(5, Math.ceil(words / 200))
      } else if (p.type !== 'video') {
        total += PILL_DEFAULT_MIN[p.type] ?? 10
      }
    }
  }
  return total
}

export default async function CollaboratorTrailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('*')
    .eq('user_id', user!.id)
    .eq('trail_id', id)
    .single()

  if (!enrollment) notFound()

  const { data: trail } = await supabase
    .from('trails')
    .select('*, modules(*, pills(*))')
    .eq('id', id)
    .single()

  if (!trail) notFound()

  const t = trail as TrailWithContent
  const e = enrollment as Enrollment

  const { data: progressRows } = await supabase
    .from('progress')
    .select('pill_id, completed')
    .eq('enrollment_id', e.id)

  const completedPillIds = new Set(
    (progressRows ?? []).filter((p) => p.completed).map((p) => p.pill_id)
  )

  const modules = [...(t.modules ?? [])].sort((a, b) => a.order_index - b.order_index)
  modules.forEach((m) => {
    m.pills = [...(m.pills ?? [])].sort((a, b) => a.order_index - b.order_index)
  })

  const total = modules.reduce((sum, m) => sum + m.pills.length, 0)
  const done = completedPillIds.size
  const pct = total === 0 ? 0 : Math.round((done / total) * 100)
  const isComplete = total > 0 && done === total

  const workloadMinutes = calcWorkloadMinutes(modules)

  const brand = await getBrandConfig(t.company_id)
  const { data: existingCert } = await supabase
    .from('certificates')
    .select('id')
    .eq('enrollment_id', e.id)
    .maybeSingle()

  return (
    <div>
      <Link href="/home" className="text-sm text-gray-500 hover:text-gray-900">
        ← Voltar
      </Link>

      <h1 className="text-2xl font-bold text-gray-900 mt-4">{t.title}</h1>
      <p className="text-gray-500 mt-1">{t.description || 'Sem descrição'}</p>

      {isComplete && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-xl p-6 text-center">
          <div className="text-3xl">🎉</div>
          <p className="font-semibold text-green-800 mt-2">Trilha concluída!</p>
          <p className="text-sm text-green-700 mt-1 mb-4">
            Você concluiu todas as pílulas desta trilha.
          </p>
          <CertificateButton
            userId={user!.id}
            enrollmentId={e.id}
            trailId={t.id}
            collaboratorName={user!.full_name}
            trailTitle={t.title}
            platformName={brand.platform_name}
            primaryColor={brand.primary_color}
            secondaryColor={brand.secondary_color}
            logoUrl={brand.logo_url}
            workloadMinutes={workloadMinutes}
            showWorkload={brand.show_workload_on_certificate}
            template={brand.certificate_template}
            alreadyIssued={!!existingCert}
          />
        </div>
      )}

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
          <span>{done} de {total} pílulas concluídas</span>
          <span>{pct}%</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-[var(--color-primary)] rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="space-y-4 mt-8">
        {modules.map((module, idx) => (
          <div key={module.id} className="bg-white rounded-xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900">
              {idx + 1}. {module.title}
            </h3>
            <ul className="mt-3 space-y-2">
              {module.pills.map((pill, pillIdx) => {
                const isDone = completedPillIds.has(pill.id)
                return (
                  <li key={pill.id}>
                    <Link
                      href={`/trilha/${t.id}/${pill.id}`}
                      className="flex items-center gap-3 text-sm rounded-lg px-3 py-2 hover:bg-gray-50 transition-colors"
                    >
                      <span className={isDone ? 'text-green-600' : 'text-gray-300'}>
                        {isDone ? '✓' : '○'}
                      </span>
                      <span className="text-xs text-gray-400 font-medium w-4 text-right">{pillIdx + 1}.</span>
                      <span>{PILL_ICON[pill.type] ?? '📄'}</span>
                      <span className={isDone ? 'text-gray-500 line-through' : 'text-gray-800'}>
                        {pill.title}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
