import { readFileSync, writeFileSync } from 'fs'

const { buildCertificatePdf } = await import('../lib/certificate.ts')

function toDataUrl(path) {
  const buf = readFileSync(path)
  return `data:image/png;base64,${buf.toString('base64')}`
}

async function generate(name, template, logoPath) {
  const doc = await buildCertificatePdf({
    template,
    collaboratorName: 'Maria da Silva Santos',
    trailTitle: 'Fundamentos de Atendimento ao Cliente',
    platformName: 'Totvs Brasil Central Unidade Agro',
    primaryColor: '#1D4E8F',
    secondaryColor: '#D97706',
    logoBase64: logoPath ? toDataUrl(logoPath) : null,
    workloadMinutes: 145,
    showWorkload: true,
    issuedAt: new Date('2026-07-15'),
    certificateId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    appUrl: 'https://evoluigente.vercel.app',
  })
  const outPath = `scripts/${name}.pdf`
  writeFileSync(outPath, Buffer.from(doc.output('arraybuffer')))
  console.log('Gerado:', outPath)
}

await generate('preview-diagonal', 'diagonal', 'scripts/test-logo-wide.png')
await generate('preview-classico', 'classico', 'scripts/test-logo-wide.png')
await generate('preview-minimalista', 'minimalista', 'scripts/test-logo-wide.png')
await generate('preview-elegante', 'elegante', 'scripts/test-logo-wide.png')
await generate('preview-premium', 'premium', 'scripts/test-logo-wide.png')
