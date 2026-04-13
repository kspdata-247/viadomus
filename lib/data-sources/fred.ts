const FRED_BASE = 'https://api.stlouisfed.org/fred'

async function fetchSeries(seriesId: string, limit = 1) {
  const url = `${FRED_BASE}/series/observations?series_id=${seriesId}&api_key=${process.env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=${limit}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`FRED error: ${res.status}`)
  const data = await res.json()
  return data.observations
}

export async function getMortgageRate() {
  const obs = await fetchSeries('MORTGAGE30US', 1)
  return parseFloat(obs[0]?.value) || null
}

export async function getNationalVacancyRate() {
  const obs = await fetchSeries('RRVRUSQ156N', 1)
  return parseFloat(obs[0]?.value) || null
}

// Metro series IDs for building permits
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
