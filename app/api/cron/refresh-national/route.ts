import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Refreshes national-level data (mortgage rate, home values, rents, vacancy, unemployment)
 * from FRED + BLS into the `national_data` table. Triggered by an external cron job
 * via curl with the CRON_SECRET bearer token.
 *
 * This endpoint is the only writer to `national_data`. The app reads from that table
 * (via lib/data-sources/national.ts and lib/data-sources/fred.ts) on every request.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface FredObs { date: string; value: string }

async function fetchFredSeries(seriesId: string, limit = 13): Promise<FredObs[]> {
  const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${process.env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=${limit}`
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`FRED ${seriesId}: ${res.status}`)
  const data = await res.json()
  return (data?.observations || []).filter((o: FredObs) => o.value !== '.')
}

/**
 * Get latest non-empty value + YoY change from a FRED series.
 * Returns null if there isn't enough data.
 */
function latestWithYoy(obs: FredObs[]): { value: number; yoy: number } | null {
  if (obs.length < 2) return null
  const latest = parseFloat(obs[0].value)
  const yearAgo = parseFloat(obs[Math.min(12, obs.length - 1)].value)
  if (isNaN(latest) || isNaN(yearAgo) || yearAgo === 0) return null
  return {
    value: latest,
    yoy: parseFloat(((latest - yearAgo) / yearAgo * 100).toFixed(1)),
  }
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
  // Auth: bearer token must match CRON_SECRET. This is the only thing protecting
  // a write endpoint from public access.
  const authHeader = req.headers.get('Authorization')
  const expected = `Bearer ${process.env.CRON_SECRET}`
  if (!process.env.CRON_SECRET || authHeader !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const startedAt = Date.now()

  // Fire all FRED + BLS calls in parallel. Failures are logged but don't fail the
  // whole refresh — partial updates are better than skipping the cycle entirely.
  const [mortgage, homeValue, rent, vacancy, unemployment] = await Promise.allSettled([
    fetchFredSeries('MORTGAGE30US', 1),                 // Weekly 30yr fixed
    fetchFredSeries('MSPUS', 13),                       // Quarterly median sales price
    fetchFredSeries('MEDNAINUSM052N', 13),              // Monthly median rent
    fetchFredSeries('RRVRUSQ156N', 1),                  // Quarterly rental vacancy
    fetchBlsUnemployment(),                             // Monthly unemployment
  ])

  const mortgageRate = mortgage.status === 'fulfilled' && mortgage.value[0]
    ? parseFloat(mortgage.value[0].value)
    : null

  const homeValueData = homeValue.status === 'fulfilled' ? latestWithYoy(homeValue.value) : null
  const rentData = rent.status === 'fulfilled' ? latestWithYoy(rent.value) : null

  const vacancyRate = vacancy.status === 'fulfilled' && vacancy.value[0]
    ? parseFloat(vacancy.value[0].value)
    : null

  const unemploymentRate = unemployment.status === 'fulfilled' ? unemployment.value : null

  // Build the update payload — only include fields we successfully fetched.
  // Existing values stay in place if a particular fetch failed this cycle.
  const update: Record<string, unknown> = { fetched_at: new Date().toISOString() }
  if (mortgageRate != null) update.mortgage_rate = mortgageRate
  if (homeValueData) {
    update.median_home_value = Math.round(homeValueData.value)
    update.value_yoy = homeValueData.yoy
  }
  if (rentData) {
    update.median_rent = Math.round(rentData.value)
    update.rent_yoy = rentData.yoy
  }
  if (vacancyRate != null) update.vacancy_rate = vacancyRate
  if (unemploymentRate != null) update.unemployment_rate = unemploymentRate

  const admin = createAdminClient()
  const { error } = await admin
    .from('national_data')
    .update(update)
    .eq('id', 'singleton')

  if (error) {
    console.error('[cron/refresh-national] db update failed:', error.message)
    return NextResponse.json({ error: 'Database update failed', detail: error.message }, { status: 500 })
  }

  // Report what we updated and what failed, so the cron caller can alert if needed.
  return NextResponse.json({
    ok: true,
    updated_at: update.fetched_at,
    fields_updated: Object.keys(update).filter(k => k !== 'fetched_at'),
    failures: {
      mortgage: mortgage.status === 'rejected' ? String(mortgage.reason) : null,
      home_value: homeValue.status === 'rejected' ? String(homeValue.reason) : null,
      rent: rent.status === 'rejected' ? String(rent.reason) : null,
      vacancy: vacancy.status === 'rejected' ? String(vacancy.reason) : null,
      unemployment: unemployment.status === 'rejected' ? String(unemployment.reason) : null,
    },
    duration_ms: Date.now() - startedAt,
  })
}

// Allow GET for easier manual testing — same auth required.
// External cron can use either method.
export async function GET(req: NextRequest) {
  return POST(req)
}
