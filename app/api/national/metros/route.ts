import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  const admin = createAdminClient()

  const { data } = await admin
    .from('zillow_cache')
    .select('zip, city, state, county, zhvi_value, zori_rent, zhvi_value_yoy_pct, zori_rent_yoy_pct')
    .not('city', 'is', null)
    .not('zhvi_value', 'is', null)
    .not('zori_rent', 'is', null)
    .gt('zhvi_value', 120000)
    .gt('zori_rent', 500)
    .limit(2000)

  if (!data) return NextResponse.json({ metros: [] })

  const scored = data
    .map((m: any) => ({
      ...m,
      gross_yield: parseFloat(((m.zori_rent * 12 / m.zhvi_value) * 100).toFixed(2))
    }))
    .filter((m: any) => m.gross_yield > 3 && m.gross_yield < 20)
    .sort((a: any, b: any) => b.gross_yield - a.gross_yield)
    .slice(0, 20)

  return NextResponse.json({ metros: scored })
}
