import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { MarkCompleteButton } from '@/components/player/MarkCompleteButton'
import { VideoPlayer } from '@/components/player/VideoPlayer'
import { QuizPlayer } from '@/components/player/QuizPlayer'
import type { Pill, Enrollment, QuizQuestion } from '@/lib/types'

export default async function PillViewerPage({
  params,
}: {
  params: Promise<{ id: string; pillId: string }>
}) {
  const { id, pillId } = await params
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Matrícula do colaborador nesta trilha
  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('*')
    .eq('user_id', user!.id)
    .eq('trail_id', id)
    .single()

  if (!enrollment) notFound()

  // A pílula (RLS garante que é de trilha publicada da empresa)
  const { data: pill } = await supabase
    .from('pills')
    .select('*')
    .eq('id', pillId)
    .single()

  if (!pill) notFound()

  const p = pill as Pill
  const e = enrollment as Enrollment

  // Já está concluída?
  const { data: progress } = await supabase
    .from('progress')
    .select('completed')
    .eq('enrollment_id', e.id)
    .eq('pill_id', p.id)
    .maybeSingle()

  const alreadyDone = progress?.completed ?? false

  // Vídeo ou PDF: gera signed URL temporária para o arquivo no Storage
  let fileUrl: string | null = null
  if ((p.type === 'video' || p.type === 'pdf') && p.content_url) {
    const { data: signed } = await supabase.storage
      .from('content')
      .createSignedUrl(p.content_url, 3600)
    fileUrl = signed?.signedUrl ?? null
  }

  // Quiz: busca as perguntas (sem revelar a resposta correta) + nota anterior
  let quizQuestions: Pick<QuizQuestion, 'id' | 'question' | 'options'>[] = []
  let previousScore: number | null = null
  if (p.type === 'quiz') {
    const { data: q } = await supabase
      .from('quiz_questions')
      .select('id, question, options')
      .eq('pill_id', p.id)
      .order('order_index')
    quizQuestions = q ?? []

    const { data: prog } = await supabase
      .from('progress')
      .select('score')
      .eq('enrollment_id', e.id)
      .eq('pill_id', p.id)
      .maybeSingle()
    previousScore = prog?.score ?? null
  }

  return (
    <div>
      <Link href={`/trilha/${id}`} className="text-sm text-gray-500 hover:text-gray-900">
        ← Voltar para a trilha
      </Link>

      <h1 className="text-2xl font-bold text-gray-900 mt-4 mb-4">{p.title}</h1>

      {p.type === 'video' ? (
        fileUrl ? (
          <VideoPlayer
            src={fileUrl}
            enrollmentId={e.id}
            pillId={p.id}
            trailId={id}
            alreadyDone={alreadyDone}
          />
        ) : (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
            Não foi possível carregar o vídeo.
          </div>
        )
      ) : p.type === 'pdf' ? (
        fileUrl ? (
          <>
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              <iframe src={fileUrl} className="w-full h-[70vh]" title={p.title} />
            </div>
            <div className="mt-4">
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[var(--color-primary)] hover:underline"
              >
                Abrir PDF em nova aba ↗
              </a>
            </div>
            <div className="mt-4 flex justify-end">
              <MarkCompleteButton
                enrollmentId={e.id}
                pillId={p.id}
                trailId={id}
                alreadyDone={alreadyDone}
              />
            </div>
          </>
        ) : (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
            Não foi possível carregar o PDF.
          </div>
        )
      ) : p.type === 'quiz' ? (
        alreadyDone ? (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
            <div className="text-3xl mb-2">✓</div>
            <p className="text-gray-900 font-medium">Quiz já concluído</p>
            {previousScore !== null && (
              <p className="text-2xl font-bold text-green-600 mt-2">{previousScore}%</p>
            )}
          </div>
        ) : quizQuestions.length === 0 ? (
          <div className="bg-amber-50 border border-amber-200 text-amber-700 text-sm rounded-lg px-4 py-3">
            Este quiz ainda não tem perguntas.
          </div>
        ) : (
          <QuizPlayer questions={quizQuestions} pillId={p.id} trailId={id} />
        )
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-100 p-8">
            <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
              {p.content_text}
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <MarkCompleteButton
              enrollmentId={e.id}
              pillId={p.id}
              trailId={id}
              alreadyDone={alreadyDone}
            />
          </div>
        </>
      )}
    </div>
  )
}
