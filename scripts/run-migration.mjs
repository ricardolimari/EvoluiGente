import pg from 'pg'
import { readFileSync } from 'fs'

const dbUrl = readFileSync('.env.local', 'utf8')
  .split('\n')
  .find((l) => l.startsWith('SUPABASE_DB_URL='))
  ?.slice('SUPABASE_DB_URL='.length)
  .trim()

if (!dbUrl) {
  console.error('SUPABASE_DB_URL não encontrada em .env.local')
  process.exit(1)
}

const migrationFile = process.argv[2]
if (!migrationFile) {
  console.error('Uso: node scripts/run-migration.mjs <arquivo.sql>')
  process.exit(1)
}

const sql = readFileSync(migrationFile, 'utf8')

const client = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } })

try {
  await client.connect()
  await client.query(sql)
  console.log(`Migration aplicada com sucesso: ${migrationFile}`)
} catch (err) {
  console.error('Erro ao aplicar migration:', err.message || err.code || err)
  console.error(err)
  process.exit(1)
} finally {
  await client.end()
}
