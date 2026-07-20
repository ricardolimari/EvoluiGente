/**
 * Rate limit simples em memória, por chave (ex: IP + rota).
 *
 * Limitação conhecida: o contador vive na memória da instância serverless —
 * reseta a cada cold start e não é compartilhado entre instâncias diferentes
 * rodando em paralelo. Serve como proteção básica contra abuso repetido a
 * partir de uma mesma instância "quente", não contra um ataque distribuído
 * sustentado. Para isso, seria necessário um armazenamento compartilhado
 * (ex: Upstash Redis).
 */
type Bucket = { count: number; resetAt: number }
const buckets = new Map<string, Bucket>()

export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const bucket = buckets.get(key)

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return false
  }

  bucket.count++
  return bucket.count > limit
}

/** Extrai o IP do cliente a partir dos headers que a Vercel injeta. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return request.headers.get('x-real-ip') ?? 'unknown'
}
