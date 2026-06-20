import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'

type Plan = {
  key: string
  name: string
  price: string
  maxUsers: string
  features: string[]
}

const PLANS: Plan[] = [
  {
    key: 'starter',
    name: 'Starter',
    price: 'R$ 97',
    maxUsers: 'até 10 colaboradores',
    features: ['Trilhas ilimitadas', 'Vídeo, quiz e PDF', 'Certificados', 'Relatórios'],
  },
  {
    key: 'growth',
    name: 'Growth',
    price: 'R$ 247',
    maxUsers: 'até 50 colaboradores',
    features: ['Tudo do Starter', 'White-label completo', 'Suporte prioritário'],
  },
  {
    key: 'pro',
    name: 'Pro',
    price: 'R$ 497',
    maxUsers: 'até 200 colaboradores',
    features: ['Tudo do Growth', 'Onboarding assistido', 'Gerente de conta'],
  },
]

export default async function PlanoPage() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: company } = await supabase
    .from('companies')
    .select('plan, max_users')
    .eq('id', user!.company_id)
    .single()

  const { count: used } = await supabase
    .from('users')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', user!.company_id)
    .eq('role', 'collaborator')

  const currentPlan = company?.plan ?? 'starter'
  const planOrder = ['starter', 'growth', 'pro']
  const currentIdx = planOrder.indexOf(currentPlan)

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900">Plano e assinatura</h1>
      <p className="text-gray-500 mt-1">Gerencie o plano da sua empresa.</p>

      {/* Uso atual */}
      <div className="mt-6 bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Plano atual</p>
            <p className="text-xl font-bold text-gray-900 capitalize">{currentPlan}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Colaboradores</p>
            <p className="text-xl font-bold text-gray-900">
              {used ?? 0} <span className="text-gray-400 text-base font-normal">/ {company?.max_users ?? 0}</span>
            </p>
          </div>
        </div>
        <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--color-primary)]"
            style={{ width: `${Math.min(100, ((used ?? 0) / (company?.max_users || 1)) * 100)}%` }}
          />
        </div>
      </div>

      {/* Planos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        {PLANS.map((plan, idx) => {
          const isCurrent = plan.key === currentPlan
          const isUpgrade = idx > currentIdx
          return (
            <div
              key={plan.key}
              className={`bg-white rounded-xl border p-6 flex flex-col ${
                isCurrent ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]' : 'border-gray-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">{plan.name}</h3>
                {isCurrent && (
                  <span className="text-xs px-2 py-1 rounded-full bg-[var(--color-primary)] text-white">
                    Atual
                  </span>
                )}
              </div>
              <p className="mt-3">
                <span className="text-2xl font-bold text-gray-900">{plan.price}</span>
                <span className="text-gray-400 text-sm">/mês</span>
              </p>
              <p className="text-sm text-gray-500 mt-1">{plan.maxUsers}</p>

              <ul className="mt-4 space-y-2 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="text-sm text-gray-600 flex items-center gap-2">
                    <span className="text-green-600">✓</span> {f}
                  </li>
                ))}
              </ul>

              <div className="mt-5">
                {isCurrent ? (
                  <button
                    disabled
                    className="w-full text-sm font-medium py-2 rounded-lg bg-gray-100 text-gray-400 cursor-default"
                  >
                    Plano atual
                  </button>
                ) : isUpgrade ? (
                  <a
                    href={`mailto:contato@evoluigente.com.br?subject=Upgrade para o plano ${plan.name}`}
                    className="block text-center w-full text-sm font-medium py-2 rounded-lg text-white bg-[var(--color-primary)] hover:opacity-90 transition-opacity"
                  >
                    Fazer upgrade
                  </a>
                ) : (
                  <button
                    disabled
                    className="w-full text-sm font-medium py-2 rounded-lg bg-gray-100 text-gray-400 cursor-default"
                  >
                    —
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <p className="text-center text-sm text-gray-400 mt-6">
        Precisa de mais de 200 colaboradores?{' '}
        <a href="mailto:contato@evoluigente.com.br?subject=Plano Enterprise" className="text-[var(--color-primary)] hover:underline">
          Fale com a gente sobre o Enterprise
        </a>
      </p>
    </div>
  )
}
