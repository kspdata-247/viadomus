import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCensusHousingData } from '@/lib/data-sources/census'
import { getMortgageRate } from '@/lib/data-sources/fred'
import { getZillowData } from '@/lib/data-sources/zillow'
import { getUnemploymentRate } from '@/lib/data-sources/bls'
import { getWalkScore } from '@/lib/data-sources/walkscore'
import { getOSMAmenities } from '@/lib/data-sources/osm'
import { getCrimeData } from '@/lib/data-sources/crime'
import { getBuildingPermits } from '@/lib/data-sources/permits'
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
    const [censusData, mortgageRate, zillowData, osmData] = await Promise.allSettled([
      getCensusHousingData(zip),
      getMortgageRate(),
      getZillowData(zip),
      getOSMAmenities(zip),
    ])

    const osm = osmData.status === 'fulfilled' ? osmData.value : null

    // Get lat/lon from OSM for Walk Score and other APIs
    const lat = osm?.lat
    const lon = osm?.lon

    const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T | null> =>
      Promise.race([p, new Promise<null>(r => setTimeout(() => r(null), ms))])

    const [unemploymentData, walkScoreData, crimeData, permitsData] = await Promise.allSettled([
      withTimeout(getUnemploymentRate(zip), 5000),
      lat && lon ? withTimeout(getWalkScore(zip, lat, lon), 5000) : Promise.resolve(null),
      withTimeout(getCrimeData(zip), 8000),
      withTimeout(getBuildingPermits(zip), 5000),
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
      // Location
      city: osm?.city ?? undefined,
      county: osm?.county ?? undefined,
      state: osm?.state ?? undefined,
      lat: osm?.lat ?? undefined,
      lon: osm?.lon ?? undefined,
      // Population
      population: censusData.status === 'fulfilled' ? censusData.value?.population ?? undefined : undefined,
      median_age: censusData.status === 'fulfilled' ? censusData.value?.median_age ?? undefined : undefined,
      // Rent by bedroom
      median_rent_studio: censusData.status === 'fulfilled' ? censusData.value?.median_rent_studio ?? undefined : undefined,
      median_rent_1bed: censusData.status === 'fulfilled' ? censusData.value?.median_rent_1bed ?? undefined : undefined,
      median_rent_2bed: censusData.status === 'fulfilled' ? censusData.value?.median_rent_2bed ?? undefined : undefined,
      median_rent_3bed: censusData.status === 'fulfilled' ? censusData.value?.median_rent_3bed ?? undefined : undefined,
      median_rent_4bed: censusData.status === 'fulfilled' ? censusData.value?.median_rent_4bed ?? undefined : undefined,
      // Employment
      unemployment_rate: unemploymentData.status === 'fulfilled' ? unemploymentData.value?.rate ?? undefined : undefined,
      unemployment_month: unemploymentData.status === 'fulfilled' ? unemploymentData.value?.month ?? undefined : undefined,
      // Walk Score
      walk_score: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.walk_score ?? undefined : undefined,
      walk_description: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.walk_description ?? undefined : undefined,
      transit_score: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.transit_score ?? undefined : undefined,
      transit_description: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.transit_description ?? undefined : undefined,
      transit_summary: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.transit_summary ?? undefined : undefined,
      bike_score: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.bike_score ?? undefined : undefined,
      bike_description: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.bike_description ?? undefined : undefined,
      // OSM Amenities
      schools_nearby: osm?.schools_count ?? undefined,
      transit_stops: osm?.transit_stops ?? undefined,
      restaurants_nearby: osm?.restaurants ?? undefined,
      parks_nearby: osm?.parks ?? undefined,
      hospitals_nearby: osm?.hospitals ?? undefined,
      // Building permits
      permits_latest: permitsData.status === 'fulfilled' ? permitsData.value?.latest_permits ?? undefined : undefined,
      permits_date: permitsData.status === 'fulfilled' ? permitsData.value?.latest_date ?? undefined : undefined,
      permits_metro: permitsData.status === 'fulfilled' ? permitsData.value?.metro_name ?? undefined : undefined,
      permits_trend: permitsData.status === 'fulfilled' ? permitsData.value?.trend ?? undefined : undefined,
      permits_trend_dates: permitsData.status === 'fulfilled' ? permitsData.value?.trend_dates ?? undefined : undefined,
      permits_national_trend: permitsData.status === 'fulfilled' ? permitsData.value?.national_trend ?? undefined : undefined,
      permits_national_latest: permitsData.status === 'fulfilled' ? permitsData.value?.national_latest ?? undefined : undefined,
      // Crime
      violent_crime_rate: crimeData.status === 'fulfilled' ? crimeData.value?.violent_crime_rate ?? undefined : undefined,
      property_crime_rate: crimeData.status === 'fulfilled' ? crimeData.value?.property_crime_rate ?? undefined : undefined,
    }

    // Calculate gross yield
    if (snapshot.zori_rent && snapshot.zhvi_value) {
      snapshot.gross_yield = parseFloat(((snapshot.zori_rent * 12 / snapshot.zhvi_value) * 100).toFixed(2))
    }

    // Always generate AI when caching fresh data
    if (withAI || !cached) {
      const ai = await generateMarketReport(zip, snapshot)
      snapshot.ai_headline = ai.headline
      snapshot.ai_sentiment = ai.sentiment
      snapshot.ai_narrative = ai.narrative || ai.verdict
      snapshot.ai_key_signals = ai.key_signals
      snapshot.ai_verdict = ai.verdict
      snapshot.ai_market_overview = ai.market_overview
      snapshot.ai_demand_analysis = ai.demand_analysis
      snapshot.ai_supply_risk = ai.supply_risk
      snapshot.ai_economic_context = ai.economic_context
      snapshot.ai_investment_outlook = ai.investment_outlook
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
