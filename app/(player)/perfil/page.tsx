import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ProfileForm } from '@/components/dashboard/ProfileForm'
import { BADGE_CATALOG, getLevelProgress } from '@/lib/gamification'

export default async function ColaboradorPerfilPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const supabase = await createClient()
  const { data: userBadgesRows } = await supabase
    .from('user_badges')
    .select('badge_id')

  const earnedIds = new Set((userBadgesRows ?? []).map((r: { badge_id: string }) => r.badge_id))

  const xp = user.xp ?? 0
  const { level, pct, remaining } = getLevelProgress(xp)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Meu perfil</h1>
        <p className="text-gray-500 mt-1">Seu progresso e conquistas.</p>
      </div>

      {/* Nível e XP */}
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Nível</p>
            <p className="text-xl font-bold text-gray-900 mt-0.5">{level.label}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500 mb-0.5">Total de XP</p>
            <p className="text-2xl font-bold text-amber-600">⚡ {xp}</p>
          </div>
        </div>

        <div className="space-y-1.5">
          {!level.isLast && (
            <div className="flex justify-between text-xs text-gray-400">
              <span>{level.min} XP</span>
              <span>{level.max} XP</span>
            </div>
          )}
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-400 rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          {!level.isLast ? (
            <p className="text-xs text-gray-400 text-right">
              {remaining} XP para o próximo nível
            </p>
          ) : (
            <p className="text-xs text-gray-400 text-right">Nível máximo atingido!</p>
          )}
        </div>
      </div>

      {/* Conquistas */}
      <div>
        <h2 className="text-base font-semibold text-gray-900 mb-3">Conquistas</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {BADGE_CATALOG.map((badge) => {
            const earned = earnedIds.has(badge.id)
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 text-center transition-all ${
                  earned
                    ? 'border-amber-200 bg-amber-50'
                    : 'border-gray-100 bg-gray-50 opacity-50'
                }`}
              >
                <div className="text-3xl mb-2">{badge.icon}</div>
                <p className="text-xs font-semibold text-gray-900">{badge.name}</p>
                <p className="text-xs text-gray-500 mt-1 leading-tight">{badge.description}</p>
                {earned && (
                  <p className="text-xs text-amber-600 font-medium mt-2">Conquistado!</p>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Dados pessoais */}
      <div>
        <h2 className="text-base font-semibold text-gray-900 mb-3">Dados pessoais</h2>
        <ProfileForm initialName={user.full_name} initialEmail={user.email} />
      </div>
    </div>
  )
}
