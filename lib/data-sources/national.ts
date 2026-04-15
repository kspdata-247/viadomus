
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
const CACHE_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export async function getNationalBenchmarks(): Promise<NationalBenchmarks | null> {
  if (cache && Date.now() - cacheTime < CACHE_MS) return cache

  try {
    const [zoriRes, zhviRes, vacancyRes, unemploymentRes] = await Promise.allSettled([
      fetchZillowNational('zori'),
      fetchZillowNational('zhvi'),
      fetchFREDVacancy(),
      fetchBLSUnemployment(),
    ])

    const zori = zoriRes.status === 'fulfilled' ? zoriRes.value : null
    const zhvi = zhviRes.status === 'fulfilled' ? zhviRes.value : null
    const vacancy = vacancyRes.status === 'fulfilled' ? vacancyRes.value : 7.2
    const unemployment = unemploymentRes.status === 'fulfilled' ? unemploymentRes.value : 4.1

    if (!zori || !zhvi) return null

    cache = {
      median_rent: zori.value,
      rent_yoy: zori.yoy,
      median_home_value: zhvi.value,
      value_yoy: zhvi.yoy,
      vacancy_rate: vacancy,
      unemployment_rate: unemployment,
      avg_walk_score: 48,
      rent_to_income_pct: 29,
      fetched_at: new Date().toISOString(),
    }
    cacheTime = Date.now()
    return cache
  } catch { return null }
}

async function fetchZillowNational(type: 'zori' | 'zhvi'): Promise<{ value: number; yoy: number } | null> {
  try {
    const url = type === 'zori'
      ? 'https://files.zillowstatic.com/research/public_csvs/zori/Metro_zori_uc_sfrcondomfr_sm_month.csv'
      : 'https://files.zillowstatic.com/research/public_csvs/zhvi/Metro_zhvi_uc_sfrcondo_tier_0.33_0.67_sm_sa_month.csv'
    
    const res = await fetch(url)
    const text = await res.text()
    const lines = text.split('\n')
    const headers = lines[0].split(',')
    
    // Find United States row (RegionID 102001 or RegionName "United States")
    for (const line of lines.slice(1)) {
      if (line.includes('United States')) {
        const cols = line.split(',')
        const row: Record<string, string> = {}
        headers.forEach((h, i) => { row[h] = cols[i] || '' })
        
        const dateCols = Object.keys(row).filter(k => k.startsWith('20') && row[k]).sort()
        if (dateCols.length < 13) return null
        
        const latest = parseFloat(row[dateCols[dateCols.length - 1]])
        const yearAgo = parseFloat(row[dateCols[dateCols.length - 13]])
        const yoy = parseFloat(((latest - yearAgo) / yearAgo * 100).toFixed(1))
        
        return { value: Math.round(latest), yoy }
      }
    }
    return null
  } catch { return null }
}

async function fetchFREDVacancy(): Promise<number> {
  try {
    const url = 'https://api.stlouisfed.org/fred/series/observations?series_id=RRVRUSQ156N&api_key=' + process.env.FRED_API_KEY + '&file_type=json&sort_order=desc&limit=1'
    const res = await fetch(url)
    const data = await res.json()
    return parseFloat(data?.observations?.[0]?.value) || 7.2
  } catch { return 7.2 }
}

async function fetchBLSUnemployment(): Promise<number> {
  try {
    const url = 'https://api.bls.gov/publicAPI/v2/timeseries/data/LNS14000000?startyear=2024&endyear=2024&registrationkey=' + process.env.BLS_API_KEY
    const res = await fetch(url)
    const data = await res.json()
    return parseFloat(data?.Results?.series?.[0]?.data?.[0]?.value) || 4.1
  } catch { return 4.1 }
}
