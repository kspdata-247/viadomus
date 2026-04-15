// FRED Building Permits series IDs by metro/county
// Format: state_prefix -> { county_series, metro_series, metro_name }
const ZIP_TO_PERMITS: Record<string, { series: string; name: string }> = {
  // Ohio
  '43': { series: 'COLU139BPPRIVSA', name: 'Columbus, OH MSA' },
  '44': { series: 'COLU139BPPRIVSA', name: 'Columbus, OH MSA' },
  '45': { series: 'COLU139BPPRIVSA', name: 'Columbus, OH MSA' },
  // Texas
  '78': { series: 'AUST148BPPRIVSA', name: 'Austin, TX MSA' },
  '77': { series: 'HOUS126BPPRIVSA', name: 'Houston, TX MSA' },
  '75': { series: 'DALL119BPPRIVSA', name: 'Dallas, TX MSA' },
  '76': { series: 'DALL119BPPRIVSA', name: 'Dallas, TX MSA' },
  // Tennessee
  '37': { series: 'NASH148BPPRIVSA', name: 'Nashville, TN MSA' },
  // Arizona
  '85': { series: 'PHOE149BPPRIVSA', name: 'Phoenix, AZ MSA' },
  '86': { series: 'PHOE149BPPRIVSA', name: 'Phoenix, AZ MSA' },
  // Colorado
  '80': { series: 'DENV119BPPRIVSA', name: 'Denver, CO MSA' },
  '81': { series: 'DENV119BPPRIVSA', name: 'Denver, CO MSA' },
  // Georgia
  '30': { series: 'ATLA112BPPRIVSA', name: 'Atlanta, GA MSA' },
  '31': { series: 'ATLA112BPPRIVSA', name: 'Atlanta, GA MSA' },
  // North Carolina
  '27': { series: 'RALE149BPPRIVSA', name: 'Raleigh, NC MSA' },
  '28': { series: 'CHAR149BPPRIVSA', name: 'Charlotte, NC MSA' },
  // Florida
  '32': { series: 'JACK149BPPRIVSA', name: 'Jacksonville, FL MSA' },
  '33': { series: 'MIAM133BPPRIVSA', name: 'Miami, FL MSA' },
  '34': { series: 'MIAM133BPPRIVSA', name: 'Miami, FL MSA' },
  // New York
  '10': { series: 'NEWY636BPPRIVSA', name: 'New York, NY MSA' },
  '11': { series: 'NEWY636BPPRIVSA', name: 'New York, NY MSA' },
  // California
  '90': { series: 'LOSA148BPPRIVSA', name: 'Los Angeles, CA MSA' },
  '91': { series: 'LOSA148BPPRIVSA', name: 'Los Angeles, CA MSA' },
  '92': { series: 'SAND148BPPRIVSA', name: 'San Diego, CA MSA' },
  '94': { series: 'SANF148BPPRIVSA', name: 'San Francisco, CA MSA' },
  '95': { series: 'SANF148BPPRIVSA', name: 'San Francisco, CA MSA' },
  // Illinois
  '60': { series: 'CHIC148BPPRIVSA', name: 'Chicago, IL MSA' },
  '61': { series: 'CHIC148BPPRIVSA', name: 'Chicago, IL MSA' },
  // Washington
  '98': { series: 'SEAT148BPPRIVSA', name: 'Seattle, WA MSA' },
  // Oregon
  '97': { series: 'PORT148BPPRIVSA', name: 'Portland, OR MSA' },
  // Nevada
  '89': { series: 'LASV148BPPRIVSA', name: 'Las Vegas, NV MSA' },
  // Utah
  '84': { series: 'SALT148BPPRIVSA', name: 'Salt Lake City, UT MSA' },
  // Missouri
  '63': { series: 'STLO148BPPRIVSA', name: 'St. Louis, MO MSA' },
  '64': { series: 'KANS148BPPRIVSA', name: 'Kansas City, MO MSA' },
  // Indiana
  '46': { series: 'INDI148BPPRIVSA', name: 'Indianapolis, IN MSA' },
  // Wisconsin
  '53': { series: 'MILW148BPPRIVSA', name: 'Milwaukee, WI MSA' },
  // Pennsylvania
  '19': { series: 'PHIL148BPPRIVSA', name: 'Philadelphia, PA MSA' },
  '15': { series: 'PITT148BPPRIVSA', name: 'Pittsburgh, PA MSA' },
  // Maryland/DC
  '20': { series: 'WASH148BPPRIVSA', name: 'Washington, DC MSA' },
  '21': { series: 'BALT148BPPRIVSA', name: 'Baltimore, MD MSA' },
  // Virginia
  '22': { series: 'WASH148BPPRIVSA', name: 'Washington, DC MSA' },
  '23': { series: 'RICH148BPPRIVSA', name: 'Richmond, VA MSA' },
  // South Carolina
  '29': { series: 'CHAR149BPPRIVSA', name: 'Charlotte, NC MSA' },
  // Alabama
  '35': { series: 'BIRM148BPPRIVSA', name: 'Birmingham, AL MSA' },
  // Louisiana
  '70': { series: 'NEWO148BPPRIVSA', name: 'New Orleans, LA MSA' },
  // Oklahoma
  '73': { series: 'OKLA148BPPRIVSA', name: 'Oklahoma City, OK MSA' },
  '74': { series: 'TULS148BPPRIVSA', name: 'Tulsa, OK MSA' },
  // Kansas
  '66': { series: 'KANS148BPPRIVSA', name: 'Kansas City, MO MSA' },
  // Nebraska
  '68': { series: 'OMAH148BPPRIVSA', name: 'Omaha, NE MSA' },
  // Michigan
  '48': { series: 'DETR148BPPRIVSA', name: 'Detroit, MI MSA' },
  // Minnesota
  '55': { series: 'MINN148BPPRIVSA', name: 'Minneapolis, MN MSA' },
}

export interface PermitData {
  latest_permits: number
  latest_date: string
  metro_name: string
  trend: number[]
  trend_dates: string[]
  national_trend?: number[]
  national_latest?: number
}

// Fallback: use national permits data scaled by population
const NATIONAL_SERIES = { series: 'PERMIT', name: 'National Average' }

export async function getBuildingPermits(zip: string): Promise<PermitData | null> {
  const prefix = zip.substring(0, 2)
  const config = ZIP_TO_PERMITS[prefix] || null

  try {
    const seriesId = config ? config.series : 'PERMIT'
    const metroName = config ? config.name : 'National (no local data)'
    const url = 'https://api.stlouisfed.org/fred/series/observations?series_id=' + seriesId +
      '&api_key=' + process.env.FRED_API_KEY +
      '&file_type=json&sort_order=desc&limit=13'
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    const obs = data?.observations?.filter((o: any) => o.value !== '.') || []
    if (!obs.length) return null

    const latest = obs[0]
    const trend = obs.slice(0, 12).reverse().map((o: any) => Math.round(parseFloat(o.value)))
    const trend_dates = obs.slice(0, 12).reverse().map((o: any) => o.date.substring(0, 7))

    // Fetch national permits for comparison
    let national_trend: number[] = []
    let national_latest = 0
    try {
      const natUrl = 'https://api.stlouisfed.org/fred/series/observations?series_id=PERMIT&api_key=' + process.env.FRED_API_KEY + '&file_type=json&sort_order=desc&limit=13'
      const natRes = await fetch(natUrl)
      const natData = await natRes.json()
      const natObs = natData?.observations?.filter((o: any) => o.value !== '.') || []
      // National is in thousands, normalize to same scale as local by ratio
      const natLatest = parseFloat(natObs[0]?.value) * 1000
      const localLatest = Math.round(parseFloat(latest.value))
      const ratio = localLatest / natLatest
      national_trend = natObs.slice(0, 12).reverse().map((o: any) => Math.round(parseFloat(o.value) * 1000 * ratio))
      national_latest = Math.round(natLatest)
    } catch {}

    return {
      latest_permits: Math.round(parseFloat(latest.value)),
      latest_date: latest.date.substring(0, 7),
      metro_name: metroName,
      trend,
      trend_dates,
      national_trend,
      national_latest,
    }
  } catch { return null }
}
