export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@vercel/postgres'
import { getRequests } from '@/lib/db/queries'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const token = req.headers.get('x-internal-token')
  if (!token || token !== process.env.INTERNAL_SECRET) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    // Test 1: direct SQL
    const direct = await sql`SELECT id, company_name, status FROM requests ORDER BY id DESC`

    // Test 2: via getRequests() function
    let viaFunction: unknown = null
    let functionError: string | null = null
    try {
      viaFunction = await getRequests()
    } catch (e) {
      functionError = String(e)
    }

    return NextResponse.json({
      direct_count: direct.rows.length,
      direct_rows: direct.rows,
      via_function_count: Array.isArray(viaFunction) ? viaFunction.length : null,
      via_function_rows: viaFunction,
      via_function_error: functionError,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
