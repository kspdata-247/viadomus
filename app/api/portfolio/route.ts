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

// POST - save a market (enforces portfolio_limit)
export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { zip, city, state, notes } = await req.json()
  if (!zip) return NextResponse.json({ error: 'zip required' }, { status: 400 })

  const admin = createAdminClient()

  // Check if this zip is already saved — upsert should not count against limit
  const { data: existing } = await admin
    .from('saved_markets')
    .select('id')
    .eq('user_id', user.id)
    .eq('zip', zip)
    .maybeSingle()

  if (!existing) {
    // New save — enforce limit
    const { data: profile } = await admin
      .from('users')
      .select('portfolio_limit, portfolio_used')
      .eq('id', user.id)
      .single()

    const limit = profile?.portfolio_limit ?? 0
    const used = profile?.portfolio_used ?? 0
    if (used >= limit) {
      const msg = limit === 0
        ? 'Portfolio saves require a paid plan. Upgrade to save markets.'
        : `Portfolio limit reached (${used}/${limit}). Upgrade for more saves.`
      return NextResponse.json({ error: msg }, { status: 403 })
    }
  }

  const { error } = await admin.from('saved_markets').upsert({
    user_id: user.id, zip, city, state, notes
  }, { onConflict: 'user_id,zip' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Sync counter to true count (safer than ++ — handles any drift)
  const { count } = await admin
    .from('saved_markets')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
  await admin.from('users').update({ portfolio_used: count ?? 0 }).eq('id', user.id)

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

  // Sync counter
  const { count } = await admin
    .from('saved_markets')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
  await admin.from('users').update({ portfolio_used: count ?? 0 }).eq('id', user.id)

  return NextResponse.json({ success: true })
}
