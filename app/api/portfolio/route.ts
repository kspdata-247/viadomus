import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// GET - list saved markets with latest data
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminClient()
  const { data: saved } = await admin
    .from('saved_markets')
    .select('*')
    .eq('user_id', user.id)
    .order('saved_at', { ascending: false })

  if (!saved || saved.length === 0) return NextResponse.json({ markets: [] })

  // Fetch latest market data for each saved zip
  const zips = saved.map((s: any) => s.zip)
  const { data: marketData } = await admin
    .from('market_cache')
    .select('zip, data')
    .in('zip', zips)

  const dataByZip: Record<string, any> = {}
  marketData?.forEach((m: any) => { dataByZip[m.zip] = m.data })

  const markets = saved.map((s: any) => ({
    ...s,
    market: dataByZip[s.zip] || null,
  }))

  return NextResponse.json({ markets })
}

// POST - save a market
export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { zip, city, state, notes } = await req.json()
  if (!zip) return NextResponse.json({ error: 'zip required' }, { status: 400 })

  const admin = createAdminClient()
  const { error } = await admin.from('saved_markets').upsert({
    user_id: user.id, zip, city, state, notes
  }, { onConflict: 'user_id,zip' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}

// DELETE - remove a saved market
export async function DELETE(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { zip } = await req.json()
  const admin = createAdminClient()
  await admin.from('saved_markets').delete().eq('user_id', user.id).eq('zip', zip)
  return NextResponse.json({ success: true })
}
