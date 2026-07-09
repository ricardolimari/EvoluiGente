import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const enrollmentId = body?.enrollmentId as string | undefined
  const pillId       = body?.pillId       as string | undefined
  const trailId      = body?.trailId      as string | undefined

  if (!enrollmentId || !pillId || !trailId) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 })
  }

  // Verifica que a matrícula pertence ao usuário atual
  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('id')
    .eq('id', enrollmentId)
    .eq('user_id', user.id)
    .single()

  if (!enrollment) {
    return NextResponse.json({ error: 'Matrícula não encontrada.' }, { status: 403 })
  }

  // Upsert progress
  const { error: upsertError } = await supabase.from('progress').upsert(
    {
      enrollment_id: enrollmentId,
      pill_id: pillId,
      completed: true,
      completed_at: new Date().toISOString(),
    },
    { onConflict: 'enrollment_id,pill_id' }
  )

  if (upsertError) {
    return NextResponse.json({ error: 'Erro ao salvar progresso.' }, { status: 500 })
  }

  // Gamificação via admin client (função SECURITY DEFINER restrita ao service_role)
  const admin = createAdminClient()
  const { data: gamification } = await admin.rpc('award_gamification', {
    p_user_id:  user.id,
    p_trail_id: trailId,
    p_score:    null,
  })

  return NextResponse.json({
    ok: true,
    xp_gained:  (gamification as { xp_gained: number } | null)?.xp_gained  ?? 10,
    new_badges: (gamification as { new_badges: string[] } | null)?.new_badges ?? [],
  })
}
