import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCensusHousingData } from '@/lib/data-sources/census'
import { getMortgageRate } from '@/lib/data-sources/fred'
import { getZillowData } from '@/lib/data-sources/zillow'
import { generateMarketReport } from '@/lib/ai/market-report'
import { ZipMarketSnapshot } from '@/types'

const CACHE_TTL_DAYS = 30

export async function GET(req: NextRequest) {
  const zip = req.nextUrl.searchParams.get('zip')
  const withAI = req.nextUrl.searchParams.get('ai') === 'true'

  if (!zip || !/^\d{5}$/.test(zip)) {
    return NextResponse.json({ error: 'Invalid zip code' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Check cache
  const admin = createAdminClient()
  const { data: cached } = await admin
    .from('market_cache')
    .select('data, cached_at')
    .eq('zip', zip)
    .single()

  if (cached) {
    const age = (Date.now() - new Date(cached.cached_at).getTime()) / (1000 * 60 * 60 * 24)
    if (age < CACHE_TTL_DAYS) {
      return NextResponse.json({ ...cached.data, cached: true })
    }
  }

  // Check user limits
  if (user) {
    const { data: userData } = await admin
      .from('users')
      .select('plan, reports_used, reports_limit')
      .eq('id', user.id)
      .single()

    if (userData && userData.reports_used >= userData.reports_limit) {
      return NextResponse.json({ error: 'Report limit reached. Please upgrade your plan.' }, { status: 403 })
    }
  }

  try {
    // Fetch free data sources in parallel
    const [censusData, mortgageRate, zillowData] = await Promise.allSettled([
      getCensusHousingData(zip),
      getMortgageRate(),
      getZillowData(zip),
    ])

    const snapshot: ZipMarketSnapshot = {
      zip,
      median_rent: censusData.status === 'fulfilled' ? censusData.value?.median_rent : undefined,
      vacancy_rate: censusData.status === 'fulfilled' ? censusData.value?.vacancy_rate : undefined,
      renter_pct: censusData.status === 'fulfilled' ? censusData.value?.renter_pct : undefined,
      median_household_income: censusData.status === 'fulfilled' ? censusData.value?.median_household_income : undefined,
      mortgage_rate: mortgageRate.status === 'fulfilled' ? mortgageRate.value ?? undefined : undefined,
      zori_rent: zillowData.status === 'fulfilled' ? zillowData.value?.zori_rent ?? undefined : undefined,
      zori_rent_yoy_pct: zillowData.status === 'fulfilled' ? zillowData.value?.zori_rent_yoy_pct ?? undefined : undefined,
      zori_spark: zillowData.status === 'fulfilled' ? zillowData.value?.zori_spark ?? undefined : undefined,
      zhvi_value: zillowData.status === 'fulfilled' ? zillowData.value?.zhvi_value ?? undefined : undefined,
      zhvi_value_yoy_pct: zillowData.status === 'fulfilled' ? zillowData.value?.zhvi_value_yoy_pct ?? undefined : undefined,
      zhvi_spark: zillowData.status === 'fulfilled' ? zillowData.value?.zhvi_spark ?? undefined : undefined,
      zhvi_labels: zillowData.status === 'fulfilled' ? zillowData.value?.zhvi_labels ?? undefined : undefined,
      zori_labels: zillowData.status === 'fulfilled' ? zillowData.value?.zori_labels ?? undefined : undefined,
    }

    // Generate AI narrative
    if (withAI) {
      const ai = await generateMarketReport(zip, snapshot)
      snapshot.ai_headline = ai.headline
      snapshot.ai_sentiment = ai.sentiment
      snapshot.ai_narrative = ai.narrative
      snapshot.ai_key_signals = ai.key_signals
    }

    snapshot.cached_at = new Date().toISOString()

    // Store in cache
    await admin.from('market_cache').upsert({ zip, data: snapshot, cached_at: snapshot.cached_at })

    // Increment usage
    if (user) {
      await admin.rpc('increment_reports_used', { user_id: user.id })
      await admin.from('api_usage').insert({ user_id: user.id, endpoint: 'market', zip })
    }

    return NextResponse.json({ ...snapshot, cached: false })
  } catch (err) {
    console.error('Market route error:', err)
    return NextResponse.json({ error: 'Failed to fetch market data' }, { status: 500 })
  }
}
