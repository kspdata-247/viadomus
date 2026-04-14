import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(req: NextRequest) {
  const zip = req.nextUrl.searchParams.get('zip')
  if (!zip) return NextResponse.json({ comparables: [] })

  const admin = createAdminClient()

  const { data: source } = await admin
    .from('zillow_cache')
    .select('zip, city, county, state, zhvi_value, zori_rent')
    .eq('zip', zip)
    .single()

  if (!source?.state) {
    console.log('No state for zip:', zip, 'source:', source)
    return NextResponse.json({ comparables: [] })
  }
  console.log('Source:', source.zip, source.city, source.state, source.zhvi_value)

  const minValue = Math.round((source.zhvi_value || 0) * 0.65)
  const maxValue = Math.round((source.zhvi_value || 0) * 1.35)

  const { data: matches, error: matchError } = await admin
    .from('zillow_cache')
    .select('zip, city, county, state, zhvi_value, zori_rent, zhvi_value_yoy_pct, zori_rent_yoy_pct')
    .eq('state', source.state)
    .neq('zip', zip)
    .gte('zhvi_value', minValue)
    .lte('zhvi_value', maxValue)
    .not('city', 'is', null)
    .limit(50)
  
  console.log('matchError:', matchError, 'matches count:', matches?.length)

  console.log('Matches found:', matches?.length, 'error:', !matches)
  if (!matches || matches.length === 0) return NextResponse.json({ comparables: [] })

  const sourceValue = source.zhvi_value || 0
  const sourceRent = source.zori_rent || 0

  const scored = matches
    .map((m: any) => {
      const grossYield = m.zori_rent && m.zhvi_value
        ? parseFloat(((m.zori_rent * 12 / m.zhvi_value) * 100).toFixed(2)) : 0
      const valueDiff = Math.abs((m.zhvi_value - sourceValue) / sourceValue)
      const rentDiff = sourceRent > 0 ? Math.abs(((m.zori_rent || 0) - sourceRent) / sourceRent) : 1
      const similarity = 1 - (valueDiff + rentDiff) / 2
      return { ...m, gross_yield: grossYield, similarity }
    })
    .filter((m: any) => m.similarity > 0.4 && m.gross_yield > 0 && m.zori_rent)
    .sort((a: any, b: any) => b.gross_yield - a.gross_yield)
    .slice(0, 4)

  return NextResponse.json({ comparables: scored })
}
