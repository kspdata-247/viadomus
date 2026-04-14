import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(req: NextRequest) {
  const zip = req.nextUrl.searchParams.get('zip')
  const county = req.nextUrl.searchParams.get('county')
  const state = req.nextUrl.searchParams.get('state')
  const zhvi = parseFloat(req.nextUrl.searchParams.get('zhvi') || '0')
  const zori = parseFloat(req.nextUrl.searchParams.get('zori') || '0')

  if (!zip || !state) return NextResponse.json({ comparables: [] })

  const admin = createAdminClient()

  // Find zips in same county first, then same state
  // Similar home value (±30%) and has rent data
  const minZhvi = Math.round(zhvi * 0.7)
  const maxZhvi = Math.round(zhvi * 1.3)

  const { data } = await admin
    .from('zillow_cache')
    .select('zip, city, county, state, zhvi_value, zori_rent, zhvi_value_yoy_pct, zori_rent_yoy_pct')
    .eq('state', state)
    .neq('zip', zip)
    .not('city', 'is', null)
    .not('zori_rent', 'is', null)
    .gte('zhvi_value', minZhvi)
    .lte('zhvi_value', maxZhvi)
    .order('zhvi_value', { ascending: true })
    .limit(20)

  if (!data?.length) return NextResponse.json({ comparables: [] })

  // Prioritise same county, then sort by similarity
  const sameCounty = data.filter(r => r.county === county)
  const otherState = data.filter(r => r.county !== county)
  const sorted = [...sameCounty, ...otherState].slice(0, 5)

  // Calculate gross yield for each
  const comparables = sorted.map(r => ({
    zip: r.zip,
    city: r.city,
    county: r.county,
    zhvi_value: r.zhvi_value,
    zori_rent: r.zori_rent,
    zhvi_value_yoy_pct: r.zhvi_value_yoy_pct,
    zori_rent_yoy_pct: r.zori_rent_yoy_pct,
    gross_yield: r.zori_rent && r.zhvi_value
      ? parseFloat(((r.zori_rent * 12 / r.zhvi_value) * 100).toFixed(2))
      : null,
  }))

  return NextResponse.json({ comparables })
}
