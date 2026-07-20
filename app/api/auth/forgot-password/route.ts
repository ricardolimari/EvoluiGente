import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/resend'
import { passwordResetEmail } from '@/lib/emailTemplates'
import { isRateLimited, getClientIp } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = (body?.email ?? '').trim().toLowerCase()

  if (!email) {
    return NextResponse.json({ error: 'Informe um e-mail.' }, { status: 400 })
  }

  // Evita spam de e-mails de recuperação para o mesmo endereço ou a partir do mesmo IP
  if (
    isRateLimited(`forgot-password:ip:${getClientIp(request)}`, 10, 10 * 60 * 1000) ||
    isRateLimited(`forgot-password:email:${email}`, 3, 10 * 60 * 1000)
  ) {
    return NextResponse.json({ error: 'Muitas tentativas. Tente novamente mais tarde.' }, { status: 429 })
  }

  const admin = createAdminClient()
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://evoluigente.com.br'

  // Sempre responde OK (mesmo se o e-mail não existir) para não revelar quais contas existem
  try {
    const { data, error } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: { redirectTo: `${appUrl}/redefinir-senha` },
    })

    if (!error && data.properties?.action_link) {
      const { data: profile } = await admin
        .from('users')
        .select('company_id')
        .eq('email', email)
        .maybeSingle()

      let platformName = 'EvoluiGente'
      if (profile?.company_id) {
        const { data: brand } = await admin
          .from('brand_configs')
          .select('platform_name')
          .eq('company_id', profile.company_id)
          .maybeSingle()
        platformName = brand?.platform_name ?? platformName
      }

      await sendEmail({
        to: email,
        subject: `Redefinir senha — ${platformName}`,
        html: passwordResetEmail({ resetUrl: data.properties.action_link, platformName }),
      })
    }
  } catch (err) {
    console.error('Erro ao processar recuperação de senha:', err)
  }

  return NextResponse.json({ ok: true })
}
