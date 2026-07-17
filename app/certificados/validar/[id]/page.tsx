import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'

type CertRow = {
  id: string
  issued_at: string
  users: { full_name: string } | null
  trails: { title: string; companies: { name: string } | null } | null
}

export default async function ValidarCertificadoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const admin = createAdminClient()

  const { data: cert } = await admin
    .from('certificates')
    .select('id, issued_at, users(full_name), trails(title, companies(name))')
    .eq('id', id)
    .maybeSingle()

  const c = cert as unknown as CertRow | null

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <Link href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="EvoluiGente" className="h-10 w-auto mx-auto" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
          {c ? (
            <>
              <div className="text-4xl mb-3">✅</div>
              <h1 className="text-lg font-semibold text-gray-900">Certificado autêntico</h1>
              <div className="mt-6 text-left space-y-3">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Concluinte</p>
                  <p className="text-sm font-medium text-gray-900">{c.users?.full_name ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Trilha</p>
                  <p className="text-sm font-medium text-gray-900">{c.trails?.title ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Emitido por</p>
                  <p className="text-sm font-medium text-gray-900">{c.trails?.companies?.name ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Data de emissão</p>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(c.issued_at).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="text-4xl mb-3">❌</div>
              <h1 className="text-lg font-semibold text-gray-900">Certificado não encontrado</h1>
              <p className="text-sm text-gray-500 mt-2">
                Este código não corresponde a nenhum certificado emitido pela EvoluiGente.
              </p>
            </>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Verificação de autenticidade — EvoluiGente
        </p>
      </div>
    </div>
  )
}
