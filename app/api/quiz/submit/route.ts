import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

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

  // Gamificação (SECURITY DEFINER, service_role only)
  // Exclusiva para funcionários internos — cliente externo (Evolui Store) nunca acumula XP/badge
  const admin = createAdminClient()
  const { data: profile } = await admin.from('users').select('role').eq('id', user.id).single()

  let gamification: { xp_gained: number; new_badges: string[] } | null = null
  if (profile?.role !== 'external') {
    const { data } = await admin.rpc('award_gamification', {
      p_user_id:  user.id,
      p_trail_id: trailId,
      p_score:    score,
    })
    gamification = data
  }

  return NextResponse.json({
    correct,
    total,
    score,
    xp_gained:  gamification?.xp_gained  ?? 0,
    new_badges: gamification?.new_badges ?? [],
  })
}
