'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Impersonating = { name: string; email: string }

export function ImpersonationBanner() {
  const [target, setTarget] = useState<Impersonating | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const raw = localStorage.getItem('impersonating')
    if (raw) {
      try {
        setTarget(JSON.parse(raw))
      } catch {
        localStorage.removeItem('impersonating')
      }
    }
  }, [])

  async function handleReturn() {
    setLoading(true)
    const supabase = createClient()
    const raw = sessionStorage.getItem('admin_session_backup')

    if (raw) {
      const { access_token, refresh_token } = JSON.parse(raw)
      await supabase.auth.setSession({ access_token, refresh_token })
      sessionStorage.removeItem('admin_session_backup')
    } else {
      await supabase.auth.signOut()
    }

    localStorage.removeItem('impersonating')
    window.location.href = '/admin'
  }

  if (!target) return null

  return (
    <div className="sticky top-0 z-[200] bg-amber-500 text-white text-sm px-4 py-2 flex items-center justify-center gap-3 shadow-md">
      <span>
        👁 Você está acessando como <strong>{target.name}</strong> ({target.email})
      </span>
      <button
        onClick={handleReturn}
        disabled={loading}
        className="bg-white/20 hover:bg-white/30 transition-colors rounded-lg px-3 py-1 text-xs font-semibold disabled:opacity-50"
      >
        {loading ? 'Voltando...' : 'Voltar para admin'}
      </button>
    </div>
  )
}
