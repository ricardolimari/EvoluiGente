'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type TrailOption = { id: string; title: string; status: string }
type AssignedEnrollment = { id: string; trail_id: string; trail_title: string }

export function AssignTrailButton({
  collaboratorId,
  collaboratorName,
  trails,
  assignedEnrollments,
}: {
  collaboratorId: string
  collaboratorName: string
  trails: TrailOption[]
  assignedEnrollments: AssignedEnrollment[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const assignedTrailIds = assignedEnrollments.map((e) => e.trail_id)
  const available = trails.filter(
    (t) => t.status === 'published' && !assignedTrailIds.includes(t.id)
  )

  async function assign(trailId: string) {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const { error: insertError } = await supabase.from('enrollments').insert({
      user_id: collaboratorId,
      trail_id: trailId,
      assigned_by: user?.id,
      status: 'pending',
    })
    if (insertError) {
      setError('Erro ao atribuir. Tente novamente.')
      setLoading(false)
      return
    }
    setLoading(false)
    router.refresh()
  }

  async function removeEnrollment(enrollmentId: string) {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { error: delError } = await supabase
      .from('enrollments')
      .delete()
      .eq('id', enrollmentId)
    if (delError) {
      setError('Erro ao remover trilha. Tente novamente.')
      setLoading(false)
      return
    }
    setLoading(false)
    router.refresh()
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-[var(--color-primary)] text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
      >
        Gerenciar trilhas
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Trilhas</h2>
            <p className="text-sm text-gray-500 mb-5">
              <span className="font-medium">{collaboratorName}</span>
            </p>

            {/* Trilhas atribuídas */}
            {assignedEnrollments.length > 0 && (
              <div className="mb-5">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                  Atribuídas
                </p>
                <ul className="space-y-2">
                  {assignedEnrollments.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-2 border border-gray-100 rounded-lg px-3 py-2">
                      <span className="text-sm text-gray-800">{e.trail_title}</span>
                      <button
                        onClick={() => removeEnrollment(e.id)}
                        disabled={loading}
                        className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors disabled:opacity-50 shrink-0"
                      >
                        Remover
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Atribuir nova trilha */}
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                Atribuir trilha
              </p>
              {available.length === 0 ? (
                <p className="text-sm text-gray-400 py-2">
                  Nenhuma trilha publicada disponível.
                </p>
              ) : (
                <ul className="space-y-2">
                  {available.map((t) => (
                    <li key={t.id}>
                      <button
                        onClick={() => assign(t.id)}
                        disabled={loading}
                        className="w-full text-left text-sm border border-gray-200 rounded-lg px-3 py-2.5 hover:border-indigo-300 hover:bg-indigo-50 transition-colors disabled:opacity-50"
                      >
                        + {t.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2 mt-3">
                {error}
              </div>
            )}

            <div className="flex justify-end mt-4">
              <button
                onClick={() => { setOpen(false); setError(null) }}
                className="text-sm text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
