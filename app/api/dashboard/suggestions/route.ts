import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/resend'
import { improvementSuggestionEmail } from '@/lib/emailTemplates'

const NOTIFY_EMAIL = 'evoluigente@gmail.com'

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  manager: 'Gestor',
  collaborator: 'Colaborador',
  external: 'Aluno externo',
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const { data: profile } = await supabase
    .from('users')
    .select('full_name, email, role, company_id')
    .eq('id', user.id)
    .single()

  if (!profile) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const message = (body?.message ?? '').trim()

  if (!message) {
    return NextResponse.json({ error: 'Escreva sua sugestão antes de enviar.' }, { status: 400 })
  }
  if (message.length > 4000) {
    return NextResponse.json({ error: 'Sugestão muito longa.' }, { status: 400 })
  }

  const admin = createAdminClient()

  const { error: insertError } = await admin.from('improvement_suggestions').insert({
    user_id: user.id,
    company_id: profile.company_id,
    message,
  })

  if (insertError) {
    console.error('Erro ao salvar sugestão:', insertError)
    return NextResponse.json({ error: 'Erro ao enviar sugestão.' }, { status: 500 })
  }

  let companyName: string | null = null
  if (profile.company_id) {
    const { data: company } = await admin
      .from('companies')
      .select('name')
      .eq('id', profile.company_id)
      .maybeSingle()
    companyName = company?.name ?? null
  }

  try {
    await sendEmail({
      to: NOTIFY_EMAIL,
      subject: 'Nova sugestão de melhoria — EvoluiGente',
      html: improvementSuggestionEmail({
        fullName: profile.full_name,
        email: profile.email,
        role: ROLE_LABELS[profile.role] ?? profile.role,
        companyName,
        message,
      }),
    })
  } catch (err) {
    // A sugestão já foi salva; o e-mail é best-effort e não deve bloquear a resposta ao usuário
    console.error('Erro ao enviar e-mail de sugestão:', err)
  }

  return NextResponse.json({ ok: true })
}
