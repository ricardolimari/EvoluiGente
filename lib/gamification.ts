export const BADGE_CATALOG = [
  { id: 'first_pill',   name: 'Primeira Pílula',  description: 'Concluiu a primeira pílula de aprendizado', icon: '🌱' },
  { id: 'pills_5',      name: '5 Pílulas',         description: 'Concluiu 5 pílulas no total',               icon: '⚡' },
  { id: 'pills_20',     name: 'Vinte Pílulas',     description: 'Concluiu 20 pílulas no total',              icon: '🔥' },
  { id: 'quiz_perfect', name: 'Quiz Perfeito',     description: 'Tirou 100% em um quiz',                     icon: '🎯' },
  { id: 'first_trail',  name: 'Primeira Trilha',   description: 'Completou a primeira trilha inteira',       icon: '🏆' },
  { id: 'trails_3',     name: 'Trilheiro',         description: 'Completou 3 trilhas inteiras',              icon: '🌟' },
] as const

export type BadgeId = typeof BADGE_CATALOG[number]['id']

const LEVELS = [
  { label: 'Aprendiz',    min: 0,   max: 100  },
  { label: 'Praticante',  min: 100, max: 300  },
  { label: 'Especialista',min: 300, max: 600  },
  { label: 'Mestre',      min: 600, max: Infinity },
] as const

export function getLevel(xp: number) {
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp < LEVELS[i].max) return { ...LEVELS[i], isLast: i === LEVELS.length - 1 }
  }
  return { ...LEVELS[LEVELS.length - 1], isLast: true }
}

export function getLevelProgress(xp: number) {
  const level = getLevel(xp)
  if (level.isLast) return { level, pct: 100, remaining: 0 }
  const range = level.max - level.min
  const pct = Math.min(100, Math.round(((xp - level.min) / range) * 100))
  const remaining = level.max - xp
  return { level, pct, remaining }
}

export function badgeLabel(id: string): string {
  return BADGE_CATALOG.find((b) => b.id === id)?.name ?? id
}

export function badgeIcon(id: string): string {
  return BADGE_CATALOG.find((b) => b.id === id)?.icon ?? '🏅'
}
