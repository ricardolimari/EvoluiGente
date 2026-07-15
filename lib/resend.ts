import { Resend } from 'resend'

/** Remove BOM e espaços que às vezes contaminam variáveis de ambiente copiadas via terminal. */
function clean(value: string | undefined): string {
  return (value ?? '').replace(/^﻿/, '').trim()
}

const DEFAULT_FROM = 'EvoluiGente <naoresponda@evoluigente.com.br>'

/**
 * Cliente Resend — envio de e-mails transacionais.
 * USAR APENAS no servidor (API routes / Server Actions).
 */
function getResendClient() {
  return new Resend(clean(process.env.RESEND_API_KEY))
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string
  subject: string
  html: string
}) {
  const resend = getResendClient()
  const from = clean(process.env.RESEND_FROM_EMAIL) || DEFAULT_FROM

  const { error } = await resend.emails.send({ from, to, subject, html })

  if (error) {
    throw new Error(`Erro ao enviar e-mail: ${error.message}`)
  }
}
