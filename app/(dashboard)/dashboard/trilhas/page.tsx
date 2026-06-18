import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { formatDate } from '@/lib/utils'
import { CreateTrailButton } from '@/components/dashboard/CreateTrailButton'
import type { Trail } from '@/lib/types'

const STATUS_LABEL: Record<string, { text: string; className: string }> = {
  draft: { text: 'Rascunho', className: 'bg-gray-100 text-gray-600' },
  published: { text: 'Publicada', className: 'bg-green-100 text-green-700' },
  archived: { text: 'Arquivada', className: 'bg-amber-100 text-amber-700' },
}

export default async function TrilhasPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: trails, error } = await supabase
    .from('trails')
    .select('*')
    .eq('company_id', user!.company_id)
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Trilhas</h1>
          <p className="text-gray-500 mt-1">Crie e gerencie as trilhas de treinamento.</p>
        </div>
        <CreateTrailButton />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          Erro ao carregar trilhas. Tente novamente.
        </div>
      )}

      {!error && (!trails || trails.length === 0) && (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
          <p className="text-gray-500">Nenhuma trilha criada ainda.</p>
          <p className="text-gray-400 text-sm mt-1">
            Clique em &quot;Nova Trilha&quot; para começar.
          </p>
        </div>
      )}

      {!error && trails && trails.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(trails as Trail[]).map((trail) => {
            const status = STATUS_LABEL[trail.status] ?? STATUS_LABEL.draft
            return (
              <Link
                key={trail.id}
                href={`/dashboard/trilhas/${trail.id}`}
                className="bg-white rounded-xl border border-gray-100 p-5 hover:border-indigo-200 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-gray-900">{trail.title}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${status.className}`}>
                    {status.text}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                  {trail.description || 'Sem descrição'}
                </p>
                <p className="text-xs text-gray-400 mt-4">
                  Criada em {formatDate(trail.created_at)}
                </p>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
