import { NextRequest, NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api/middleware'
import { getNationalBenchmarks } from '@/lib/data-sources/national'

export async function GET(req: NextRequest) {
  const { user, error } = await validateApiKey(req)
  if (error || !user) {
    return NextResponse.json({ error }, { status: 401 })
  }

  try {
    const data = await getNationalBenchmarks()
    return NextResponse.json({ ...data, _meta: { note: 'National benchmarks — no call limit' } })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch national data' }, { status: 500 })
  }
}
