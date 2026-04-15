import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(req: NextRequest) {
  const zip = req.nextUrl.searchParams.get('zip')
  if (!zip) return NextResponse.json({ error: 'zip required' }, { status: 400 })

  const admin = createAdminClient()
  const { data, error } = await admin
    .from('historical_cache')
    .select('*')
    .eq('zip', zip)
    .single()

  if (error || !data) {
    return NextResponse.json({ zip, value_history: [], rent_history: [], value_total_local: 0, value_total_us: 0, rent_total_local: 0, rent_total_us: 0 })
  }

  return NextResponse.json(data)
}
