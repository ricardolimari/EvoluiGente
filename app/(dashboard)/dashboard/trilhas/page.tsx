import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { CreateTrailButton } from '@/components/dashboard/CreateTrailButton'
import { TrilhasList } from '@/components/dashboard/TrilhasList'
import type { Trail } from '@/lib/types'

export default async function TrilhasPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: trails, error } = await supabase
    .from('trails')
    .select('*')
    .eq('company_id', user!.company_id)
    .order('order_index', { ascending: true })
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
        <TrilhasList initialTrails={trails as Trail[]} />
      )}
    </div>
  )
}
