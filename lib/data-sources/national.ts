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

let cache: NationalBenchmarks | null = null
let cacheTime = 0
const CACHE_MS = 24 * 60 * 60 * 1000

export async function getNationalBenchmarks(): Promise<NationalBenchmarks> {
  if (cache && Date.now() - cacheTime < CACHE_MS) return cache

  const [homeValueRes, rentRes, vacancyRes, unemploymentRes] = await Promise.allSettled([
    fetchFREDSeries('MSPUS'),
    fetchFREDSeries('MEDNAINUSM052N'),
    fetchFREDVacancy(),
    fetchBLSUnemployment(),
  ])

  const homeValue = homeValueRes.status === 'fulfilled' ? homeValueRes.value : { value: 366019, yoy: 0.4 }
  const rent = rentRes.status === 'fulfilled' ? rentRes.value : { value: 1910, yoy: 1.8 }
  const vacancy = vacancyRes.status === 'fulfilled' ? vacancyRes.value : 7.2
  const unemployment = unemploymentRes.status === 'fulfilled' ? unemploymentRes.value : 4.1

  cache = {
    median_home_value: homeValue.value,
    value_yoy: homeValue.yoy,
    median_rent: rent.value,
    rent_yoy: rent.yoy,
    vacancy_rate: vacancy,
    unemployment_rate: unemployment,
    avg_walk_score: 48,
    rent_to_income_pct: 29,
    fetched_at: new Date().toISOString(),
  }
  cacheTime = Date.now()
  return cache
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
  return parseFloat(data?.observations?.[0]?.value) || 7.2
}

async function fetchBLSUnemployment(): Promise<number> {
  const url = `https://api.bls.gov/publicAPI/v2/timeseries/data/LNS14000000?startyear=2025&endyear=2025&registrationkey=${process.env.BLS_API_KEY}`
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
  const data = await res.json()
  return parseFloat(data?.Results?.series?.[0]?.data?.[0]?.value) || 4.1
}
