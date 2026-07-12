import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

/** Remove BOM e espaços que às vezes contaminam variáveis de ambiente copiadas via terminal. */
function clean(value: string | undefined): string {
  return (value ?? '').replace(/^﻿/, '').trim()
}

/**
 * Cliente S3 apontando para o Cloudflare R2.
 * USAR APENAS no servidor — as credenciais nunca podem chegar ao navegador.
 */
function getR2Client() {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${clean(process.env.R2_ACCOUNT_ID)}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: clean(process.env.R2_ACCESS_KEY_ID),
      secretAccessKey: clean(process.env.R2_SECRET_ACCESS_KEY),
    },
  })
}

const BUCKET = () => clean(process.env.R2_BUCKET_NAME)

/** Gera uma URL assinada para upload direto do navegador (PUT), válida por poucos minutos. */
export async function getUploadUrl(key: string, contentType: string): Promise<string> {
  const client = getR2Client()
  const command = new PutObjectCommand({ Bucket: BUCKET(), Key: key, ContentType: contentType })
  return getSignedUrl(client, command, { expiresIn: 300 })
}

/** Gera uma URL assinada para leitura (GET) — usada para reproduzir vídeo/PDF. */
export async function getDownloadUrl(key: string, expiresInSeconds = 3600): Promise<string> {
  const client = getR2Client()
  const command = new GetObjectCommand({ Bucket: BUCKET(), Key: key })
  return getSignedUrl(client, command, { expiresIn: expiresInSeconds })
}

/** Remove um ou mais objetos do bucket. */
export async function deleteObjects(keys: string[]): Promise<void> {
  if (keys.length === 0) return
  const client = getR2Client()
  await client.send(
    new DeleteObjectsCommand({
      Bucket: BUCKET(),
      Delete: { Objects: keys.map((Key) => ({ Key })) },
    })
  )
}
