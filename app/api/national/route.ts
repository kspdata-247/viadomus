import { NextResponse } from 'next/server'
import { getNationalBenchmarks } from '@/lib/data-sources/national'

export async function GET() {
  const benchmarks = await getNationalBenchmarks()
  if (!benchmarks) return NextResponse.json({ error: 'Failed to fetch national benchmarks' }, { status: 500 })
  return NextResponse.json(benchmarks)
}
