'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function ImpersonateButton({
  email,
  name,
}: {
  email: string
  name: string
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  async function handleImpersonate() {
    setLoading(true)
    setError(null)

    const supabase = createClient()

    // 1) Guarda a sessão atual do admin para poder voltar depois
    const { data: currentSession } = await supabase.auth.getSession()
    if (currentSession.session) {
      sessionStorage.setItem(
        'admin_session_backup',
        JSON.stringify({
          access_token: currentSession.session.access_token,
          refresh_token: currentSession.session.refresh_token,
        })
      )
    }

    // 2) Pede o token de troca de sessão ao servidor (só admin pode gerar)
    const res = await fetch('/api/admin/impersonate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Erro ao gerar acesso.')
      setLoading(false)
      return
    }

    // 3) Troca a sessão no navegador para a do usuário-alvo
    const { error: verifyError } = await supabase.auth.verifyOtp({
      type: 'magiclink',
      token_hash: data.tokenHash,
    })

    if (verifyError) {
      setError('Erro ao trocar de sessão: ' + verifyError.message)
      setLoading(false)
      return
    }

    localStorage.setItem('impersonating', JSON.stringify({ name, email }))
    window.location.href = '/'
  }

  return (
    <div>
      <button
        onClick={handleImpersonate}
        disabled={loading}
        className="text-xs font-medium text-indigo-600 px-2.5 py-1.5 rounded-lg border border-indigo-200 hover:bg-indigo-50 transition-colors disabled:opacity-50 whitespace-nowrap"
      >
        {loading ? 'Acessando...' : 'Acessar como este usuário'}
      </button>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}
