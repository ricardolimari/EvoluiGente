/** Iugu e Pagar.me autenticam via HTTP Basic Auth: token/secret key como usuário, senha vazia. */
export function basicAuthHeader(token: string): string {
  return `Basic ${Buffer.from(`${token}:`).toString('base64')}`
}
