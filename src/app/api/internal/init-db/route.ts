export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { initSchema } from '@/lib/db/schema'

/**
 * One-time database initialisation endpoint.
 * Protected by the same INTERNAL_SECRET used for orchestration.
 *
 * Call once after deploying:
 *   curl -X POST https://your-app.vercel.app/api/internal/init-db \
 *        -H "x-internal-token: <INTERNAL_SECRET>"
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const token = req.headers.get('x-internal-token')
  if (!token || token !== process.env.INTERNAL_SECRET) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    await initSchema()
    return NextResponse.json({ ok: true, message: 'Schema initialized successfully' })
  } catch (err) {
    console.error('[init-db]', err)
    return NextResponse.json(
      { error: 'Failed to initialize schema', detail: String(err) },
      { status: 500 }
    )
  }
}
