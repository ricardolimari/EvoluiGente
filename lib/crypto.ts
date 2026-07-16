import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

/**
 * Criptografia simétrica (AES-256-GCM) para credenciais sensíveis
 * (ex: chave de API do gateway de pagamento de cada empresa).
 * USAR APENAS no servidor — a chave nunca pode chegar ao navegador.
 */
function getKey(): Buffer {
  const key = process.env.CREDENTIALS_ENCRYPTION_KEY
  if (!key) throw new Error('CREDENTIALS_ENCRYPTION_KEY não configurada.')
  const buf = Buffer.from(key, 'base64')
  if (buf.length !== 32) throw new Error('CREDENTIALS_ENCRYPTION_KEY precisa ter 32 bytes (base64).')
  return buf
}

/** Retorna base64(iv[12] + authTag[16] + ciphertext). */
export function encrypt(plaintext: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', getKey(), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return Buffer.concat([iv, authTag, ciphertext]).toString('base64')
}

export function decrypt(payload: string): string {
  const buf = Buffer.from(payload, 'base64')
  const iv = buf.subarray(0, 12)
  const authTag = buf.subarray(12, 28)
  const ciphertext = buf.subarray(28)
  const decipher = createDecipheriv('aes-256-gcm', getKey(), iv)
  decipher.setAuthTag(authTag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
}
