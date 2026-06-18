import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { formatDate } from '@/lib/utils'

type CertRow = {
  id: string
  trail_id: string
  issued_at: string
  certificate_url: string | null
  trails: { title: string } | null
}

export default async function CertificadosPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: certs } = await supabase
    .from('certificates')
    .select('id, trail_id, issued_at, certificate_url, trails(title)')
    .eq('user_id', user!.id)
    .order('issued_at', { ascending: false })

  const list = (certs ?? []) as unknown as CertRow[]

  // Gera signed URLs para download
  const withUrls = await Promise.all(
    list.map(async (c) => {
      let url: string | null = null
      if (c.certificate_url) {
        const { data } = await supabase.storage
          .from('certificates')
          .createSignedUrl(c.certificate_url, 3600)
        url = data?.signedUrl ?? null
      }
      return { ...c, signedUrl: url }
    })
  )

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Meus Certificados</h1>
      <p className="text-gray-500 mt-1">Certificados das trilhas que você concluiu.</p>

      {withUrls.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center mt-6">
          <p className="text-gray-500">Você ainda não tem certificados.</p>
          <p className="text-gray-400 text-sm mt-1">
            Conclua uma trilha para gerar o seu primeiro.
          </p>
        </div>
      ) : (
        <div className="space-y-3 mt-6">
          {withUrls.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-xl border border-gray-100 p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏆</span>
                <div>
                  <p className="font-medium text-gray-900">{c.trails?.title ?? 'Trilha'}</p>
                  <p className="text-xs text-gray-400">Emitido em {formatDate(c.issued_at)}</p>
                </div>
              </div>
              {c.signedUrl ? (
                <a
                  href={c.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-white px-4 py-2 rounded-lg transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--color-primary)' }}
                >
                  Baixar
                </a>
              ) : (
                <span className="text-xs text-gray-400">Indisponível</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
