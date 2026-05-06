/**
 * Run once after creating the Vercel Postgres database to initialize the schema.
 *
 * Usage:
 *   npx tsx scripts/migrate.ts
 *
 * Requires POSTGRES_URL to be set (copy from .env.local).
 */

import { initSchema } from '../src/lib/db/schema'

async function main() {
  console.log('Running database migrations...')
  await initSchema()
  console.log('Done. Tables created (or already exist).')
  process.exit(0)
}

main().catch((err) => {
  console.error('Migration failed:', err)
  process.exit(1)
})
