import { createAdminClient } from '@/lib/supabase/admin'

export interface NationalBenchmarks {
  median_rent: number
  rent_yoy: number
  median_home_value: number
  value_yoy: number
  vacancy_rate: number
  unemployment_rate: number
  avg_walk_score: number
  rent_to_income_pct: number
  fetched_at: string
}

// Sensible defaults used only if every fallback call fails on a totally empty table.
const FALLBACKS: NationalBenchmarks = {
  median_home_value: 366019,
  value_yoy: 0.4,
  median_rent: 1910,
  rent_yoy: 1.8,
  vacancy_rate: 7.2,
  unemployment_rate: 4.1,
  avg_walk_score: 48,
  rent_to_income_pct: 29,
  fetched_at: new Date(0).toISOString(),
}

/**
 * Read national benchmarks from the cached `national_data` table.
 *
 * The table is refreshed by the weekly cron at /api/cron/refresh-national.
 * If a row exists with values, return it. If the row is empty (first-run before
 * any cron has succeeded), fall back to live FRED+BLS calls — same logic as
 * before — so the app keeps working.
 */
export async function getNationalBenchmarks(): Promise<NationalBenchmarks> {
  try {
    const admin = createAdminClient()
    const { data } = await admin
      .from('national_data')
      .select('*')
      .eq('id', 'singleton')
      .single()

    // If we have at least the core values, return what's in the table.
    // Missing fields fall back to constant defaults rather than triggering
    // a live fetch — the cron will fill them in on its next tick.
    if (data && data.median_home_value != null && data.median_rent != null) {
      return {
        median_home_value: Number(data.median_home_value),
        value_yoy: Number(data.value_yoy ?? FALLBACKS.value_yoy),
        median_rent: Number(data.median_rent),
        rent_yoy: Number(data.rent_yoy ?? FALLBACKS.rent_yoy),
        vacancy_rate: Number(data.vacancy_rate ?? FALLBACKS.vacancy_rate),
        unemployment_rate: Number(data.unemployment_rate ?? FALLBACKS.unemployment_rate),
        avg_walk_score: Number(data.avg_walk_score ?? FALLBACKS.avg_walk_score),
        rent_to_income_pct: Number(data.rent_to_income_pct ?? FALLBACKS.rent_to_income_pct),
        fetched_at: data.fetched_at ?? FALLBACKS.fetched_at,
      }
    }
  } catch (err) {
    console.error('[getNationalBenchmarks] cache read failed, falling back to live fetch:', err)
  }

  // First-run fallback: hit FRED + BLS directly, same as the old behaviour.
  // After the first cron success this path stops being used.
  return liveFetch()
}

async function liveFetch(): Promise<NationalBenchmarks> {
  const [homeValueRes, rentRes, vacancyRes, unemploymentRes] = await Promise.allSettled([
    fetchFREDSeries('MSPUS'),
    fetchFREDSeries('MEDNAINUSM052N'),
    fetchFREDVacancy(),
    fetchBLSUnemployment(),
  ])

  const homeValue = homeValueRes.status === 'fulfilled'
    ? homeValueRes.value
    : { value: FALLBACKS.median_home_value, yoy: FALLBACKS.value_yoy }
  const rent = rentRes.status === 'fulfilled'
    ? rentRes.value
    : { value: FALLBACKS.median_rent, yoy: FALLBACKS.rent_yoy }
  const vacancy = vacancyRes.status === 'fulfilled' ? vacancyRes.value : FALLBACKS.vacancy_rate
  const unemployment = unemploymentRes.status === 'fulfilled' ? unemploymentRes.value : FALLBACKS.unemployment_rate

  return {
    median_home_value: homeValue.value,
    value_yoy: homeValue.yoy,
    median_rent: rent.value,
    rent_yoy: rent.yoy,
    vacancy_rate: vacancy,
    unemployment_rate: unemployment,
    avg_walk_score: FALLBACKS.avg_walk_score,
    rent_to_income_pct: FALLBACKS.rent_to_income_pct,
    fetched_at: new Date().toISOString(),
  }
}

async function fetchFREDSeries(seriesId: string): Promise<{ value: number; yoy: number }> {
  const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${process.env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=13`
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  const data = await res.json()
  const obs = data?.observations?.filter((o: any) => o.value !== '.') || []
  if (obs.length < 2) throw new Error('Insufficient data')
  const latest = parseFloat(obs[0].value)
  const yearAgo = parseFloat(obs[Math.min(12, obs.length - 1)].value)
  const yoy = parseFloat(((latest - yearAgo) / yearAgo * 100).toFixed(1))
  return { value: Math.round(latest), yoy }
}

async function fetchFREDVacancy(): Promise<number> {
  const url = `https://api.stlouisfed.org/fred/series/observations?series_id=RRVRUSQ156N&api_key=${process.env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=1`
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
  const data = await res.json()
  return parseFloat(data?.observations?.[0]?.value) || FALLBACKS.vacancy_rate
}

async function fetchBLSUnemployment(): Promise<number> {
  const url = `https://api.bls.gov/publicAPI/v2/timeseries/data/LNS14000000?startyear=2025&endyear=2025&registrationkey=${process.env.BLS_API_KEY}`
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
  const data = await res.json()
  return parseFloat(data?.Results?.series?.[0]?.data?.[0]?.value) || FALLBACKS.unemployment_rate
}
