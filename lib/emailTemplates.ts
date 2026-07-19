export function welcomeCollaboratorEmail({
  fullName,
  email,
  password,
  platformName,
  loginUrl,
}: {
  fullName: string
  email: string
  password: string
  platformName: string
  loginUrl: string
}) {
  return `
<div style="font-family: -apple-system, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #1f2937;">
  <h1 style="font-size: 20px; margin: 0 0 16px;">Bem-vindo(a), ${fullName}!</h1>
  <p style="font-size: 14px; line-height: 1.6; color: #4b5563;">
    Você foi cadastrado(a) na plataforma de treinamentos <strong>${platformName}</strong>.
    Use os dados abaixo para acessar pela primeira vez:
  </p>
  <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
    <p style="font-size: 13px; margin: 0 0 8px;"><strong>E-mail:</strong> ${email}</p>
    <p style="font-size: 13px; margin: 0;"><strong>Senha temporária:</strong> ${password}</p>
  </div>
  <a href="${loginUrl}" style="display: inline-block; background: #1D4E8F; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 10px 20px; border-radius: 8px;">
    Acessar plataforma
  </a>
  <p style="font-size: 12px; color: #9ca3af; margin-top: 24px;">
    Recomendamos trocar a senha após o primeiro acesso, em "Meu perfil".
  </p>
</div>
`
}

export function passwordResetEmail({
  resetUrl,
  platformName,
}: {
  resetUrl: string
  platformName: string
}) {
  return `
<div style="font-family: -apple-system, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #1f2937;">
  <h1 style="font-size: 20px; margin: 0 0 16px;">Redefinir senha</h1>
  <p style="font-size: 14px; line-height: 1.6; color: #4b5563;">
    Recebemos uma solicitação para redefinir a senha da sua conta em <strong>${platformName}</strong>.
    Clique no botão abaixo para criar uma nova senha:
  </p>
  <a href="${resetUrl}" style="display: inline-block; background: #1D4E8F; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 10px 20px; border-radius: 8px; margin: 12px 0;">
    Criar nova senha
  </a>
  <p style="font-size: 12px; color: #9ca3af; margin-top: 24px;">
    O link expira em 1 hora. Se você não solicitou essa alteração, pode ignorar este e-mail com segurança.
  </p>
</div>
`
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function improvementSuggestionEmail({
  fullName,
  email,
  role,
  companyName,
  message,
}: {
  fullName: string
  email: string
  role: string
  companyName: string | null
  message: string
}) {
  return `
<div style="font-family: -apple-system, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #1f2937;">
  <h1 style="font-size: 20px; margin: 0 0 16px;">Nova sugestão de melhoria</h1>
  <p style="font-size: 13px; line-height: 1.6; color: #4b5563; margin: 0 0 4px;">
    <strong>De:</strong> ${fullName} (${email})
  </p>
  <p style="font-size: 13px; line-height: 1.6; color: #4b5563; margin: 0 0 4px;">
    <strong>Papel:</strong> ${role}
  </p>
  <p style="font-size: 13px; line-height: 1.6; color: #4b5563; margin: 0 0 16px;">
    <strong>Empresa:</strong> ${companyName ?? '—'}
  </p>
  <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; white-space: pre-wrap; font-size: 14px; line-height: 1.6; color: #1f2937;">${escapeHtml(message)}</div>
</div>
`
}

export function externalPurchaseAccessEmail({
  fullName,
  trailTitle,
  accessUrl,
}: {
  fullName: string
  trailTitle: string
  accessUrl: string
}) {
  return `
<div style="font-family: -apple-system, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #1f2937;">
  <h1 style="font-size: 20px; margin: 0 0 16px;">Pagamento confirmado, ${fullName}!</h1>
  <p style="font-size: 14px; line-height: 1.6; color: #4b5563;">
    Seu acesso a <strong>${trailTitle}</strong> já está liberado. Clique no botão abaixo
    para criar sua senha e começar:
  </p>
  <a href="${accessUrl}" style="display: inline-block; background: #1D4E8F; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 10px 20px; border-radius: 8px; margin: 12px 0;">
    Criar senha e acessar
  </a>
  <p style="font-size: 12px; color: #9ca3af; margin-top: 24px;">
    O link expira em 1 hora. Se precisar de um novo, use a opção "Esqueci minha senha" na tela de login.
  </p>
</div>
`
}
