import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { CreateModuleButton } from '@/components/dashboard/CreateModuleButton'
import { CreatePillButton } from '@/components/dashboard/CreatePillButton'
import { PublishTrailButton } from '@/components/dashboard/PublishTrailButton'
import { DeleteTrailButton } from '@/components/dashboard/DeleteTrailButton'
import { DeletePillButton } from '@/components/dashboard/DeletePillButton'
import { DeleteModuleButton } from '@/components/dashboard/DeleteModuleButton'
import { EditModuleButton } from '@/components/dashboard/EditModuleButton'
import type { Trail, Module, Pill } from '@/lib/types'

type PillWithQuiz = Pill & { quiz_questions: { id: string }[] }
type ModuleWithPills = Module & { pills: PillWithQuiz[] }
type TrailWithContent = Trail & { modules: ModuleWithPills[] }

const PILL_ICON: Record<string, string> = {
  text: '📄',
  video: '🎬',
  quiz: '❓',
  pdf: '📎',
}

const STATUS_LABEL: Record<string, { text: string; className: string }> = {
  draft: { text: 'Rascunho', className: 'bg-gray-100 text-gray-600' },
  published: { text: 'Publicada', className: 'bg-green-100 text-green-700' },
  archived: { text: 'Arquivada', className: 'bg-amber-100 text-amber-700' },
}

export default async function TrailDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: trail } = await supabase
    .from('trails')
    .select('*, modules(*, pills(*, quiz_questions(id)))')
    .eq('id', id)
    .eq('company_id', user!.company_id)
    .single()

  if (!trail) notFound()

  const t = trail as TrailWithContent

  // Ordena módulos e pílulas por order_index
  const modules = [...(t.modules ?? [])].sort((a, b) => a.order_index - b.order_index)
  modules.forEach((m) => {
    m.pills = [...(m.pills ?? [])].sort((a, b) => a.order_index - b.order_index)
  })

  const status = STATUS_LABEL[t.status] ?? STATUS_LABEL.draft
  const totalPills = modules.reduce((sum, m) => sum + m.pills.length, 0)
  const emptyModules = modules.filter((m) => m.pills.length === 0).length

  return (
    <div className="max-w-3xl">
      <Link href="/dashboard/trilhas" className="text-sm text-gray-500 hover:text-gray-900">
        ← Voltar para trilhas
      </Link>

      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4 mt-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{t.title}</h1>
            <span className={`text-xs px-2 py-1 rounded-full ${status.className}`}>
              {status.text}
            </span>
          </div>
          <p className="text-gray-500 mt-1">{t.description || 'Sem descrição'}</p>
        </div>
        <div className="flex items-center gap-1">
          <DeleteTrailButton trailId={t.id} trailTitle={t.title} />
          <PublishTrailButton trailId={t.id} status={t.status} totalPills={totalPills} emptyModules={emptyModules} />
        </div>
      </div>

      {/* Módulos */}
      <div className="flex items-center justify-between mt-8 mb-3">
        <h2 className="text-lg font-semibold text-gray-900">Módulos</h2>
        <CreateModuleButton trailId={t.id} nextIndex={modules.length} />
      </div>

      {modules.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-10 text-center">
          <p className="text-gray-500">Nenhum módulo ainda.</p>
          <p className="text-gray-400 text-sm mt-1">
            Crie um módulo para começar a adicionar conteúdo.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {modules.map((module, idx) => (
          <div key={module.id} className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-gray-900 flex-1">
                {idx + 1}. {module.title}
              </h3>
              <div className="flex items-center gap-1">
                <EditModuleButton moduleId={module.id} currentTitle={module.title} />
                <DeleteModuleButton moduleId={module.id} moduleTitle={module.title} />
                <CreatePillButton
                  moduleId={module.id}
                  nextIndex={module.pills.length}
                  trailId={t.id}
                  companyId={user!.company_id}
                />
              </div>
            </div>

            {module.pills.length === 0 ? (
              <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                ⚠ Módulo vazio — adicione ao menos uma pílula para poder publicar a trilha.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {module.pills.map((pill) => (
                  <li
                    key={pill.id}
                    className="flex items-center gap-2 text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2"
                  >
                    <span>{PILL_ICON[pill.type] ?? '📄'}</span>
                    <span className="flex-1">{pill.title}</span>
                    {pill.type === 'quiz' && (
                      <Link
                        href={`/dashboard/trilhas/${t.id}/quiz/${pill.id}`}
                        className="text-[var(--color-primary)] text-xs font-medium hover:underline"
                      >
                        Perguntas ({pill.quiz_questions?.length ?? 0})
                      </Link>
                    )}
                    <DeletePillButton
                      pillId={pill.id}
                      pillType={pill.type}
                      contentUrl={pill.content_url}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
