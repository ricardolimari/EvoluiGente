export function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(' ')
}

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString('pt-BR')
}

/** Converte texto livre num slug de URL: minúsculas, sem acento, hífens no lugar de espaços. */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Slugs de empresa que colidiriam com rotas estáticas do app (ex: uma empresa
 * "Dashboard Treinamentos" viraria /dashboard/cursos/x). O proxy.ts também usa
 * essa mesma lista para nunca tratar esses prefixos como página pública de curso.
 */
export const RESERVED_COMPANY_SLUGS = new Set([
  'admin',
  'dashboard',
  'login',
  'register',
  'cadastro',
  'recuperar-senha',
  'redefinir-senha',
  'home',
  'trilha',
  'certificados',
  'perfil',
  'api',
])

export function isReservedSlug(slug: string): boolean {
  return RESERVED_COMPANY_SLUGS.has(slug)
}

/**
 * Mesma ideia do slugify(), mas pensada para rodar a cada tecla digitada
 * (onChange de um input). slugify() dá `.trim()` antes de trocar espaço por
 * traço — perfeito pra um texto pronto, mas quebra ao vivo: no instante em
 * que a pessoa aperta espaço, ele é o último caractere e o trim() apaga
 * antes de virar traço, dando a impressão de que o espaço "não funciona".
 * Aqui o traço aparece na hora, e não mexe em traço/hífen nas pontas
 * (deixa isso pro slugify()/servidor limparem quando o texto estiver pronto).
 */
export function slugifyLive(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s/g, '-')
    .replace(/-+/g, '-')
}
