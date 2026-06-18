import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const pillId = body?.pillId as string | undefined
  const trailId = body?.trailId as string | undefined
  const answers = (body?.answers ?? {}) as Record<string, number>

  if (!pillId || !trailId) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 })
  }

  // Confirma a matrícula do colaborador nesta trilha
  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('id')
    .eq('user_id', user.id)
    .eq('trail_id', trailId)
    .single()

  if (!enrollment) {
    return NextResponse.json({ error: 'Você não está matriculado nesta trilha.' }, { status: 403 })
  }

  // Busca as perguntas (com a resposta correta) no servidor
  const { data: questions } = await supabase
    .from('quiz_questions')
    .select('id, correct_index')
    .eq('pill_id', pillId)

  if (!questions || questions.length === 0) {
    return NextResponse.json({ error: 'Quiz sem perguntas.' }, { status: 400 })
  }

  // Calcula a nota
  let correct = 0
  for (const q of questions) {
    if (answers[q.id] === q.correct_index) correct++
  }
  const total = questions.length
  const score = Math.round((correct / total) * 100)

  // Grava o progresso (concluído, com a nota)
  const { error: upsertError } = await supabase.from('progress').upsert(
    {
      enrollment_id: enrollment.id,
      pill_id: pillId,
      completed: true,
      score,
      completed_at: new Date().toISOString(),
    },
    { onConflict: 'enrollment_id,pill_id' }
  )

  if (upsertError) {
    return NextResponse.json({ error: 'Erro ao salvar o resultado.' }, { status: 400 })
  }

  return NextResponse.json({ correct, total, score })
}
