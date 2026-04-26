import { createAdminClient } from '@/lib/supabase/admin'

const FRED_BASE = 'https://api.stlouisfed.org/fred'

async function fetchSeries(seriesId: string, limit = 1) {
  const url = `${FRED_BASE}/series/observations?series_id=${seriesId}&api_key=${process.env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=${limit}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`FRED error: ${res.status}`)
  const data = await res.json()
  return data.observations
}

/**
 * Get the latest 30-year fixed mortgage rate.
 *
 * Reads from the `national_data` table maintained by the weekly cron at
 * /api/cron/refresh-national. Falls back to a live FRED call only if the
 * table is empty (first-run safety) so the app keeps working before the
 * first cron tick.
 */
export async function getMortgageRate(): Promise<number | null> {
  try {
    const admin = createAdminClient()
    const { data } = await admin
      .from('national_data')
      .select('mortgage_rate')
      .eq('id', 'singleton')
      .single()
    if (data?.mortgage_rate != null) return Number(data.mortgage_rate)
  } catch (err) {
    console.error('[getMortgageRate] cache read failed, falling back to FRED:', err)
  }
  // Fallback — live FRED call. This path runs only before the first successful cron.
  const obs = await fetchSeries('MORTGAGE30US', 1)
  return parseFloat(obs[0]?.value) || null
}

/**
 * Get the latest national rental vacancy rate. Same caching pattern as above.
 */
export async function getNationalVacancyRate(): Promise<number | null> {
  try {
    const admin = createAdminClient()
    const { data } = await admin
      .from('national_data')
      .select('vacancy_rate')
      .eq('id', 'singleton')
      .single()
    if (data?.vacancy_rate != null) return Number(data.vacancy_rate)
  } catch (err) {
    console.error('[getNationalVacancyRate] cache read failed, falling back to FRED:', err)
  }
  const obs = await fetchSeries('RRVRUSQ156N', 1)
  return parseFloat(obs[0]?.value) || null
}

// Metro series IDs for building permits — these stay live since they're per-metro
// and not in the singleton row. Each market report only calls one of these.
const METRO_PERMIT_SERIES: Record<string, string> = {
  'New York':    'BPPRIV036061',
  'Los Angeles': 'BPPRIV006037',
  'Chicago':     'BPPRIV017031',
  'Houston':     'BPPRIV048201',
  'Phoenix':     'BPPRIV004013',
  'Columbus':    'BPPRIV039049',
  'Nashville':   'BPPRIV047037',
  'Austin':      'BPPRIV048453',
  'Denver':      'BPPRIV008031',
  'Atlanta':     'BPPRIV013121',
}

export async function getMetroPermits(metro: string) {
  const seriesId = METRO_PERMIT_SERIES[metro]
  if (!seriesId) return null
  const obs = await fetchSeries(seriesId, 1)
  return parseInt(obs[0]?.value) || null
}
