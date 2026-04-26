import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Refreshes national-level data into the `national_data` table. Triggered by an
 * external cron job via curl with the CRON_SECRET bearer token.
 *
 * Sources:
 *   - Mortgage rate         → FRED MORTGAGE30US (weekly)
 *   - Vacancy rate          → FRED RRVRUSQ156N (quarterly)
 *   - Unemployment          → BLS LNS14000000 (monthly)
 *   - Median home value/yoy → Zillow ZHVI medians from zillow_cache (computed)
 *   - Median rent/yoy       → Zillow ZORI medians from zillow_cache (computed)
 *
 * The Zillow medians are computed inside Postgres via the
 * compute_national_zillow_medians() RPC for speed, since the table has 26k+ rows.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface FredObs { date: string; value: string }

async function fetchFredSeries(seriesId: string, limit = 1): Promise<FredObs[]> {
  const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${process.env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=${limit}`
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`FRED ${seriesId}: ${res.status}`)
  const data = await res.json()
  return (data?.observations || []).filter((o: FredObs) => o.value !== '.')
}

async function fetchBlsUnemployment(): Promise<number | null> {
  const year = new Date().getFullYear()
  const url = `https://api.bls.gov/publicAPI/v2/timeseries/data/LNS14000000?startyear=${year - 1}&endyear=${year}&registrationkey=${process.env.BLS_API_KEY}`
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) return null
  const data = await res.json()
  const v = parseFloat(data?.Results?.series?.[0]?.data?.[0]?.value)
  return isNaN(v) ? null : v
}

export async function POST(req: NextRequest) {
  // Auth: bearer token must match CRON_SECRET
  const authHeader = req.headers.get('Authorization')
  const expected = `Bearer ${process.env.CRON_SECRET}`
  if (!process.env.CRON_SECRET || authHeader !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const startedAt = Date.now()
  const admin = createAdminClient()

  // Fire all data fetches in parallel — independent sources, partial failures OK.
  const [mortgage, vacancy, unemployment, zillowMedians] = await Promise.allSettled([
    fetchFredSeries('MORTGAGE30US', 1),
    fetchFredSeries('RRVRUSQ156N', 1),
    fetchBlsUnemployment(),
    admin.rpc('compute_national_zillow_medians'),
  ])

  const mortgageRate = mortgage.status === 'fulfilled' && mortgage.value[0]
    ? parseFloat(mortgage.value[0].value)
    : null

  const vacancyRate = vacancy.status === 'fulfilled' && vacancy.value[0]
    ? parseFloat(vacancy.value[0].value)
    : null

  const unemploymentRate = unemployment.status === 'fulfilled' ? unemployment.value : null

  // Zillow medians come back as a single-row result set
  let medianRent: number | null = null
  let rentYoy: number | null = null
  let medianHomeValue: number | null = null
  let valueYoy: number | null = null
  let zillowError: string | null = null

  if (zillowMedians.status === 'fulfilled') {
    const { data, error } = zillowMedians.value
    if (error) {
      zillowError = error.message
    } else if (Array.isArray(data) && data[0]) {
      const row = data[0]
      medianRent = row.median_rent != null ? Math.round(Number(row.median_rent)) : null
      rentYoy = row.rent_yoy != null ? Number(row.rent_yoy) : null
      medianHomeValue = row.median_home_value != null ? Math.round(Number(row.median_home_value)) : null
      valueYoy = row.value_yoy != null ? Number(row.value_yoy) : null
    }
  } else {
    zillowError = String(zillowMedians.reason)
  }

  // Build the update payload — only include fields we got real values for.
  // Existing values stay in place if a particular source failed this cycle.
  const update: Record<string, unknown> = { fetched_at: new Date().toISOString() }
  if (mortgageRate != null) update.mortgage_rate = mortgageRate
  if (vacancyRate != null) update.vacancy_rate = vacancyRate
  if (unemploymentRate != null) update.unemployment_rate = unemploymentRate
  if (medianRent != null) update.median_rent = medianRent
  if (rentYoy != null) update.rent_yoy = rentYoy
  if (medianHomeValue != null) update.median_home_value = medianHomeValue
  if (valueYoy != null) update.value_yoy = valueYoy

  const { error } = await admin
    .from('national_data')
    .update(update)
    .eq('id', 'singleton')

  if (error) {
    console.error('[cron/refresh-national] db update failed:', error.message)
    return NextResponse.json({ error: 'Database update failed', detail: error.message }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    updated_at: update.fetched_at,
    fields_updated: Object.keys(update).filter(k => k !== 'fetched_at'),
    failures: {
      mortgage: mortgage.status === 'rejected' ? String(mortgage.reason) : null,
      vacancy: vacancy.status === 'rejected' ? String(vacancy.reason) : null,
      unemployment: unemployment.status === 'rejected' ? String(unemployment.reason) : null,
      zillow_medians: zillowError,
    },
    duration_ms: Date.now() - startedAt,
  })
}

// Allow GET for easier manual testing — same auth required.
export async function GET(req: NextRequest) {
  return POST(req)
}
