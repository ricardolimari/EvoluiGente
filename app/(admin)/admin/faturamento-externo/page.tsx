import { createAdminClient } from '@/lib/supabase/admin'

function formatMonth(isoDate: string) {
  const d = new Date(isoDate)
  return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

function monthKey(isoDate: string) {
  const d = new Date(isoDate)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// Detalha só os últimos 12 meses — o total geral (abaixo) continua contando
// todo o histórico, mas via COUNT em vez de trazer cada linha pro servidor.
const DETAIL_WINDOW_MONTHS = 12

export default async function FaturamentoExternoPage() {
  const admin = createAdminClient()

  const windowStart = new Date()
  windowStart.setMonth(windowStart.getMonth() - DETAIL_WINDOW_MONTHS)

  const [{ data: purchases }, { count: totalGeral }] = await Promise.all([
    admin
      .from('external_purchases')
      .select('company_id, paid_at, companies(name)')
      .eq('status', 'paid')
      .gte('paid_at', windowStart.toISOString())
      .order('paid_at', { ascending: false }),
    admin
      .from('external_purchases')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'paid'),
  ])

  type Row = { company_id: string; paid_at: string; companies: { name: string } | null }
  const rows = (purchases ?? []) as unknown as Row[]

  // Agrupa por empresa + mês
  const groups = new Map<string, { companyName: string; month: string; count: number }>()
  for (const r of rows) {
    if (!r.paid_at) continue
    const key = `${r.company_id}|${monthKey(r.paid_at)}`
    const existing = groups.get(key)
    if (existing) {
      existing.count++
    } else {
      groups.set(key, {
        companyName: r.companies?.name ?? 'Empresa removida',
        month: formatMonth(r.paid_at),
        count: 1,
      })
    }
  }

  const list = Array.from(groups.values()).sort((a, b) => a.companyName.localeCompare(b.companyName))

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Faturamento — Evolui Store</h1>
      <p className="text-gray-500 mt-1">
        Quantidade de clientes externos convertidos por empresa e mês, para cobrança manual da taxa adicional.
      </p>

      <div className="mt-6 bg-white rounded-xl border border-gray-100 p-5">
        <p className="text-sm text-gray-500">Total de compras pagas (todo o período)</p>
        <p className="text-3xl font-bold text-gray-900 mt-1">{totalGeral ?? 0}</p>
      </div>

      <p className="text-xs text-gray-400 mt-4">
        Detalhamento por empresa e mês abaixo mostra os últimos {DETAIL_WINDOW_MONTHS} meses.
      </p>

      {list.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center mt-6">
          <p className="text-gray-500">Nenhuma venda externa registrada ainda.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden mt-6">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Empresa</th>
                <th className="text-left font-medium px-5 py-3">Mês</th>
                <th className="text-right font-medium px-5 py-3">Clientes externos pagos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {list.map((row, i) => (
                <tr key={i}>
                  <td className="px-5 py-3 font-medium text-gray-900">{row.companyName}</td>
                  <td className="px-5 py-3 text-gray-600 capitalize">{row.month}</td>
                  <td className="px-5 py-3 text-right font-semibold text-gray-900">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
