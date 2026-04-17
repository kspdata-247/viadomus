import { NextRequest, NextResponse } from 'next/server'
import { validateApiKey, incrementApiUsage } from '@/lib/api/middleware'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCensusHousingData } from '@/lib/data-sources/census'
import { getMortgageRate } from '@/lib/data-sources/fred'
import { getRentCastMarketData } from '@/lib/data-sources/rentcast'
import { getUnemploymentRate } from '@/lib/data-sources/bls'
import { getWalkScore } from '@/lib/data-sources/walkscore'
import { getOSMAmenities } from '@/lib/data-sources/osm'
import { getCrimeData } from '@/lib/data-sources/crime'
import { getBuildingPermits } from '@/lib/data-sources/permits'
import { generateMarketReport } from '@/lib/ai/market-report'

const CACHE_TTL_DAYS = 30

export async function GET(req: NextRequest) {
  const { user, error } = await validateApiKey(req)
  if (error || !user) {
    return NextResponse.json({ error }, { status: 401 })
  }

  if (user.api_calls_market >= user.api_limit_market) {
    return NextResponse.json({
      error: `Monthly API limit reached (${user.api_limit_market} market calls/mo). Resets on the 1st.`
    }, { status: 429 })
  }

  const zip = req.nextUrl.searchParams.get('zip')
  const withAI = req.nextUrl.searchParams.get('ai') !== 'false'

  if (!zip || !/^\d{5}$/.test(zip)) {
    return NextResponse.json({ error: 'Invalid zip code. Provide a 5-digit US zip code.' }, { status: 400 })
  }

  const admin = createAdminClient()

  // Check cache
  const { data: cached } = await admin
    .from('market_cache')
    .select('data, cached_at')
    .eq('zip', zip)
    .single()

  if (cached) {
    const age = (Date.now() - new Date(cached.cached_at).getTime()) / (1000 * 60 * 60 * 24)
    if (age < CACHE_TTL_DAYS) {
      await incrementApiUsage(user.id, 'market')
      return NextResponse.json({
        ...cached.data,
        cached: true,
        _meta: { calls_used: user.api_calls_market + 1, calls_limit: user.api_limit_market }
      })
    }
  }

  try {
    const [censusData, mortgageRate, rentcastData, osmData] = await Promise.allSettled([
      getCensusHousingData(zip),
      getMortgageRate(),
      getRentCastMarketData(zip),
      getOSMAmenities(zip),
    ])

    const osm = osmData.status === 'fulfilled' ? osmData.value : null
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

    const snapshot: any = {
      zip,
      city: osm?.city,
      county: osm?.county,
      state: osm?.state,
      lat: osm?.lat,
      lon: osm?.lon,
      median_rent: censusData.status === 'fulfilled' ? censusData.value?.median_rent : undefined,
      vacancy_rate: censusData.status === 'fulfilled' ? censusData.value?.vacancy_rate : undefined,
      renter_pct: censusData.status === 'fulfilled' ? censusData.value?.renter_pct : undefined,
      median_household_income: censusData.status === 'fulfilled' ? censusData.value?.median_household_income : undefined,
      population: censusData.status === 'fulfilled' ? censusData.value?.population : undefined,
      median_age: censusData.status === 'fulfilled' ? censusData.value?.median_age : undefined,
      mortgage_rate: mortgageRate.status === 'fulfilled' ? mortgageRate.value : undefined,
      zori_rent: rentcastData.status === 'fulfilled' ? rentcastData.value?.median_rent : undefined,
      zori_rent_yoy_pct: rentcastData.status === 'fulfilled' ? rentcastData.value?.rent_yoy_pct : undefined,
      zori_spark: rentcastData.status === 'fulfilled' ? rentcastData.value?.rent_history_values : undefined,
      zori_labels: rentcastData.status === 'fulfilled' ? rentcastData.value?.rent_history_labels : undefined,
      zhvi_value: rentcastData.status === 'fulfilled' ? rentcastData.value?.median_sale_price : undefined,
      zhvi_value_yoy_pct: rentcastData.status === 'fulfilled' ? rentcastData.value?.price_yoy_pct : undefined,
      zhvi_spark: rentcastData.status === 'fulfilled' ? rentcastData.value?.price_history_values : undefined,
      zhvi_labels: rentcastData.status === 'fulfilled' ? rentcastData.value?.price_history_labels : undefined,
      days_on_market: rentcastData.status === 'fulfilled' ? rentcastData.value?.sale_dom : undefined,
      active_listings: rentcastData.status === 'fulfilled' ? rentcastData.value?.active_listings : undefined,
      new_listings: rentcastData.status === 'fulfilled' ? rentcastData.value?.new_listings : undefined,
      rent_dom: rentcastData.status === 'fulfilled' ? rentcastData.value?.rent_dom : undefined,
      active_rentals: rentcastData.status === 'fulfilled' ? rentcastData.value?.active_rentals : undefined,
      price_per_sqft: rentcastData.status === 'fulfilled' ? rentcastData.value?.price_per_sqft : undefined,
      rent_per_sqft: rentcastData.status === 'fulfilled' ? rentcastData.value?.rent_per_sqft : undefined,
      rent_by_type: rentcastData.status === 'fulfilled' ? rentcastData.value?.rent_by_type : undefined,
      sale_by_type: rentcastData.status === 'fulfilled' ? rentcastData.value?.sale_by_type : undefined,
      median_rent_studio: rentcastData.status === 'fulfilled' ? rentcastData.value?.median_rent_studio : undefined,
      median_rent_1bed: rentcastData.status === 'fulfilled' ? rentcastData.value?.median_rent_1bed : undefined,
      median_rent_2bed: rentcastData.status === 'fulfilled' ? rentcastData.value?.median_rent_2bed : undefined,
      median_rent_3bed: rentcastData.status === 'fulfilled' ? rentcastData.value?.median_rent_3bed : undefined,
      median_rent_4bed: rentcastData.status === 'fulfilled' ? rentcastData.value?.median_rent_4bed : undefined,
      unemployment_rate: unemploymentData.status === 'fulfilled' ? unemploymentData.value?.rate : undefined,
      unemployment_month: unemploymentData.status === 'fulfilled' ? unemploymentData.value?.month : undefined,
      walk_score: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.walk_score : undefined,
      walk_description: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.walk_description : undefined,
      transit_score: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.transit_score : undefined,
      bike_score: walkScoreData.status === 'fulfilled' ? walkScoreData.value?.bike_score : undefined,
      schools_nearby: osm?.schools_count,
      parks_nearby: osm?.parks,
      restaurants_nearby: osm?.restaurants,
      violent_crime_rate: crimeData.status === 'fulfilled' ? crimeData.value?.violent_crime_rate : undefined,
      property_crime_rate: crimeData.status === 'fulfilled' ? crimeData.value?.property_crime_rate : undefined,
      permits_latest: permitsData.status === 'fulfilled' ? permitsData.value?.latest_permits : undefined,
      permits_metro: permitsData.status === 'fulfilled' ? permitsData.value?.metro_name : undefined,
      permits_trend: permitsData.status === 'fulfilled' ? permitsData.value?.trend : undefined,
    }

    if (snapshot.zori_rent && snapshot.zhvi_value) {
      snapshot.gross_yield = parseFloat(((snapshot.zori_rent * 12 / snapshot.zhvi_value) * 100).toFixed(2))
    }

    if (withAI) {
      const ai = await generateMarketReport(zip, snapshot)
      snapshot.ai_headline = ai.headline
      snapshot.ai_sentiment = ai.sentiment
      snapshot.ai_narrative = ai.narrative
      snapshot.ai_key_signals = ai.key_signals
      snapshot.ai_verdict = ai.verdict
      snapshot.ai_market_overview = ai.market_overview
      snapshot.ai_demand_analysis = ai.demand_analysis
      snapshot.ai_supply_risk = ai.supply_risk
      snapshot.ai_economic_context = ai.economic_context
      snapshot.ai_investment_outlook = ai.investment_outlook
    }

    snapshot.cached_at = new Date().toISOString()
    await admin.from('market_cache').upsert({ zip, data: snapshot, cached_at: snapshot.cached_at })
    await incrementApiUsage(user.id, 'market')

    return NextResponse.json({
      ...snapshot,
      cached: false,
      _meta: { calls_used: user.api_calls_market + 1, calls_limit: user.api_limit_market }
    })
  } catch (err) {
    console.error('API market error:', err)
    return NextResponse.json({ error: 'Failed to fetch market data' }, { status: 500 })
  }
}
