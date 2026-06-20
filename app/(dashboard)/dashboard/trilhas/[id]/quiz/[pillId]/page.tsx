import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { AddQuestionForm } from '@/components/dashboard/AddQuestionForm'
import { DeleteQuestionButton } from '@/components/dashboard/DeleteQuestionButton'
import { GenerateQuizButton } from '@/components/dashboard/GenerateQuizButton'
import type { Pill, QuizQuestion } from '@/lib/types'

export default async function QuizEditorPage({
  params,
}: {
  params: Promise<{ id: string; pillId: string }>
}) {
  const { id, pillId } = await params
  await getCurrentUser()
  const supabase = await createClient()

  const { data: pill } = await supabase
    .from('pills')
    .select('*')
    .eq('id', pillId)
    .single()

  if (!pill || (pill as Pill).type !== 'quiz') notFound()

  const { data: questions } = await supabase
    .from('quiz_questions')
    .select('*')
    .eq('pill_id', pillId)
    .order('order_index')

  const list = (questions ?? []) as QuizQuestion[]

  // Busca pílulas de texto e PDF da trilha para usar como fonte de geração
  type PillRow = { id: string; title: string; type: string }
  const { data: modulesWithPills } = await supabase
    .from('modules')
    .select('pills(id, title, type)')
    .eq('trail_id', id)

  const sourcePills = (modulesWithPills ?? [])
    .flatMap((m: { pills: PillRow[] }) => m.pills ?? [])
    .filter((p: PillRow) => p.type === 'text' || p.type === 'pdf')
    .map((p: PillRow) => ({ id: p.id, title: p.title, type: p.type as 'text' | 'pdf' }))

  return (
    <div className="max-w-2xl">
      <Link href={`/dashboard/trilhas/${id}`} className="text-sm text-gray-500 hover:text-gray-900">
        ← Voltar para a trilha
      </Link>

      <div className="flex items-center justify-between mt-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{(pill as Pill).title}</h1>
          <p className="text-gray-500 mt-1">Perguntas de múltipla escolha do quiz.</p>
        </div>
        <GenerateQuizButton
          pillId={pillId}
          nextIndex={list.length}
          sourcePills={sourcePills}
        />
      </div>

      {/* Lista de perguntas */}
      <div className="space-y-3 mt-6">
        {list.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
            <p className="text-gray-500">Nenhuma pergunta ainda.</p>
            <p className="text-sm text-gray-400 mt-1">
              Adicione manualmente ou use o botão <strong>✨ Gerar com IA</strong> acima.
            </p>
          </div>
        )}

        {list.map((q, idx) => (
          <div key={q.id} className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-medium text-gray-900">
                {idx + 1}. {q.question}
              </h3>
              <DeleteQuestionButton questionId={q.id} />
            </div>
            <ul className="mt-3 space-y-1">
              {q.options.map((opt, i) => (
                <li
                  key={i}
                  className={`text-sm px-3 py-1.5 rounded-lg ${
                    i === q.correct_index
                      ? 'bg-green-50 text-green-700 font-medium'
                      : 'text-gray-600'
                  }`}
                >
                  {i === q.correct_index ? '✓ ' : ''}
                  {opt}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Formulário de nova pergunta */}
      <div className="mt-6">
        <AddQuestionForm pillId={pillId} nextIndex={list.length} />
      </div>
    </div>
  )
}
