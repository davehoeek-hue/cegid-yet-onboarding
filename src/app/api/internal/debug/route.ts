export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@vercel/postgres'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const token = req.headers.get('x-internal-token')
  if (!token || token !== process.env.INTERNAL_SECRET) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const tables = await sql`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `
    const count = await sql`SELECT COUNT(*) FROM requests`
    const rows = await sql`SELECT id, company_name, status, created_at FROM requests ORDER BY id DESC LIMIT 5`

    return NextResponse.json({
      postgres_url_set: !!process.env.POSTGRES_URL,
      postgres_url_prefix: process.env.POSTGRES_URL?.slice(0, 30) + '...',
      tables: tables.rows,
      requests_count: count.rows[0],
      latest_requests: rows.rows,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
