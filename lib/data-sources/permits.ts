export interface PermitData {
  latest_permits: number
  latest_date: string
  metro_name: string
  trend: number[]
  trend_dates: string[]
  national_trend?: number[]
  national_latest?: number
}

const ZIP_PREFIX_TO_STATE: Record<string, { series: string; name: string }> = {
  '01': { series: 'MABPPRIVSA', name: 'Massachusetts' },
  '02': { series: 'MABPPRIVSA', name: 'Massachusetts' },
  '03': { series: 'NHBPPRIVSA', name: 'New Hampshire' },
  '04': { series: 'MEBPPRIVSA', name: 'Maine' },
  '05': { series: 'VTBPPRIVSA', name: 'Vermont' },
  '06': { series: 'CTBPPRIVSA', name: 'Connecticut' },
  '07': { series: 'NJBPPRIVSA', name: 'New Jersey' },
  '08': { series: 'NJBPPRIVSA', name: 'New Jersey' },
  '10': { series: 'NYBPPRIVSA', name: 'New York' },
  '11': { series: 'NYBPPRIVSA', name: 'New York' },
  '12': { series: 'NYBPPRIVSA', name: 'New York' },
  '13': { series: 'NYBPPRIVSA', name: 'New York' },
  '14': { series: 'NYBPPRIVSA', name: 'New York' },
  '15': { series: 'PABPPRIVSA', name: 'Pennsylvania' },
  '16': { series: 'PABPPRIVSA', name: 'Pennsylvania' },
  '17': { series: 'PABPPRIVSA', name: 'Pennsylvania' },
  '18': { series: 'PABPPRIVSA', name: 'Pennsylvania' },
  '19': { series: 'DEBPPRIVSA', name: 'Delaware' },
  '20': { series: 'MDBPPRIVSA', name: 'Maryland' },
  '21': { series: 'MDBPPRIVSA', name: 'Maryland' },
  '22': { series: 'VABPPRIVSA', name: 'Virginia' },
  '23': { series: 'VABPPRIVSA', name: 'Virginia' },
  '24': { series: 'VABPPRIVSA', name: 'Virginia' },
  '25': { series: 'WVBPPRIVSA', name: 'West Virginia' },
  '26': { series: 'WVBPPRIVSA', name: 'West Virginia' },
  '27': { series: 'NCBPPRIVSA', name: 'North Carolina' },
  '28': { series: 'NCBPPRIVSA', name: 'North Carolina' },
  '29': { series: 'SCBPPRIVSA', name: 'South Carolina' },
  '30': { series: 'GABPPRIVSA', name: 'Georgia' },
  '31': { series: 'GABPPRIVSA', name: 'Georgia' },
  '32': { series: 'FLBPPRIVSA', name: 'Florida' },
  '33': { series: 'FLBPPRIVSA', name: 'Florida' },
  '34': { series: 'FLBPPRIVSA', name: 'Florida' },
  '35': { series: 'ALBPPRIVSA', name: 'Alabama' },
  '36': { series: 'ALBPPRIVSA', name: 'Alabama' },
  '37': { series: 'TNBPPRIVSA', name: 'Tennessee' },
  '38': { series: 'TNBPPRIVSA', name: 'Tennessee' },
  '39': { series: 'MSBPPRIVSA', name: 'Mississippi' },
  '40': { series: 'KYBPPRIVSA', name: 'Kentucky' },
  '41': { series: 'KYBPPRIVSA', name: 'Kentucky' },
  '42': { series: 'KYBPPRIVSA', name: 'Kentucky' },
  '43': { series: 'OHBPPRIVSA', name: 'Ohio' },
  '44': { series: 'OHBPPRIVSA', name: 'Ohio' },
  '45': { series: 'OHBPPRIVSA', name: 'Ohio' },
  '46': { series: 'INBPPRIVSA', name: 'Indiana' },
  '47': { series: 'INBPPRIVSA', name: 'Indiana' },
  '48': { series: 'MIBPPRIVSA', name: 'Michigan' },
  '49': { series: 'MIBPPRIVSA', name: 'Michigan' },
  '50': { series: 'IABPPRIVSA', name: 'Iowa' },
  '51': { series: 'IABPPRIVSA', name: 'Iowa' },
  '52': { series: 'IABPPRIVSA', name: 'Iowa' },
  '53': { series: 'WIBPPRIVSA', name: 'Wisconsin' },
  '54': { series: 'WIBPPRIVSA', name: 'Wisconsin' },
  '55': { series: 'MNBPPRIVSA', name: 'Minnesota' },
  '56': { series: 'MNBPPRIVSA', name: 'Minnesota' },
  '57': { series: 'SDBPPRIVSA', name: 'South Dakota' },
  '58': { series: 'NDBPPRIVSA', name: 'North Dakota' },
  '59': { series: 'MTBPPRIVSA', name: 'Montana' },
  '60': { series: 'ILBPPRIVSA', name: 'Illinois' },
  '61': { series: 'ILBPPRIVSA', name: 'Illinois' },
  '62': { series: 'ILBPPRIVSA', name: 'Illinois' },
  '63': { series: 'MOBPPRIVSA', name: 'Missouri' },
  '64': { series: 'MOBPPRIVSA', name: 'Missouri' },
  '65': { series: 'MOBPPRIVSA', name: 'Missouri' },
  '66': { series: 'KSBPPRIVSA', name: 'Kansas' },
  '67': { series: 'KSBPPRIVSA', name: 'Kansas' },
  '68': { series: 'NEBPPRIVSA', name: 'Nebraska' },
  '69': { series: 'NEBPPRIVSA', name: 'Nebraska' },
  '70': { series: 'LABPPRIVSA', name: 'Louisiana' },
  '71': { series: 'LABPPRIVSA', name: 'Louisiana' },
  '72': { series: 'ARBPPRIVSA', name: 'Arkansas' },
  '73': { series: 'OKBPPRIVSA', name: 'Oklahoma' },
  '74': { series: 'OKBPPRIVSA', name: 'Oklahoma' },
  '75': { series: 'TXBPPRIVSA', name: 'Texas' },
  '76': { series: 'TXBPPRIVSA', name: 'Texas' },
  '77': { series: 'TXBPPRIVSA', name: 'Texas' },
  '78': { series: 'TXBPPRIVSA', name: 'Texas' },
  '79': { series: 'TXBPPRIVSA', name: 'Texas' },
  '80': { series: 'COBPPRIVSA', name: 'Colorado' },
  '81': { series: 'COBPPRIVSA', name: 'Colorado' },
  '82': { series: 'WYBPPRIVSA', name: 'Wyoming' },
  '83': { series: 'IDBPPRIVSA', name: 'Idaho' },
  '84': { series: 'UTBPPRIVSA', name: 'Utah' },
  '85': { series: 'AZBPPRIVSA', name: 'Arizona' },
  '86': { series: 'AZBPPRIVSA', name: 'Arizona' },
  '87': { series: 'NMBPPRIVSA', name: 'New Mexico' },
  '88': { series: 'NVBPPRIVSA', name: 'Nevada' },
  '89': { series: 'NVBPPRIVSA', name: 'Nevada' },
  '90': { series: 'CABPPRIVSA', name: 'California' },
  '91': { series: 'CABPPRIVSA', name: 'California' },
  '92': { series: 'CABPPRIVSA', name: 'California' },
  '93': { series: 'CABPPRIVSA', name: 'California' },
  '94': { series: 'CABPPRIVSA', name: 'California' },
  '95': { series: 'CABPPRIVSA', name: 'California' },
  '97': { series: 'ORBPPRIVSA', name: 'Oregon' },
  '98': { series: 'WABPPRIVSA', name: 'Washington' },
  '99': { series: 'WABPPRIVSA', name: 'Washington' },
}

export async function getBuildingPermits(zip: string): Promise<PermitData | null> {
  const prefix = zip.substring(0, 2)
  const config = ZIP_PREFIX_TO_STATE[prefix] || null

  try {
    const seriesId = config ? config.series : 'PERMIT'
    const metroName = config ? config.name + ' (state)' : 'National'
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

    // Fetch national for comparison
    let national_trend: number[] = []
    let national_latest = 0
    try {
      const natUrl = 'https://api.stlouisfed.org/fred/series/observations?series_id=PERMIT&api_key=' + process.env.FRED_API_KEY + '&file_type=json&sort_order=desc&limit=13'
      const natRes = await fetch(natUrl)
      const natData = await natRes.json()
      const natObs = natData?.observations?.filter((o: any) => o.value !== '.') || []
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
