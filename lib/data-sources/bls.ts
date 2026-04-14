const STATE_TO_SERIES: Record<string, string> = {
  '43': 'LAUCN390490000000003', '44': 'LAUCN390490000000003', '45': 'LAUCN390490000000003',
  '78': 'LAUCN484530000000003', '77': 'LAUCN482010000000003',
  '37': 'LAUCN470370000000003', '38': 'LAUCN470370000000003',
  '85': 'LAUCN040130000000003', '86': 'LAUCN040130000000003',
  '80': 'LAUCN080310000000003', '81': 'LAUCN080310000000003',
  '30': 'LAUCN131210000000003', '31': 'LAUCN131210000000003',
  '27': 'LAUCN370630000000003', '28': 'LAUCN370190000000003',
  '32': 'LAUCN120310000000003', '33': 'LAUCN120310000000003', '34': 'LAUCN120310000000003',
  '10': 'LAUCN360610000000003', '11': 'LAUCN360610000000003',
  '90': 'LAUCN060370000000003', '91': 'LAUCN060370000000003', '92': 'LAUCN060370000000003',
  '93': 'LAUCN060370000000003', '94': 'LAUCN060370000000003',
  '60': 'LAUCN170310000000003', '61': 'LAUCN170310000000003', '62': 'LAUCN170310000000003',
  '75': 'LAUCN484530000000003', '76': 'LAUCN484530000000003',
}

export async function getUnemploymentRate(zip: string): Promise<{ rate: number; month: string } | null> {
  const prefix = zip.substring(0, 2)
  const seriesId = STATE_TO_SERIES[prefix]
  if (!seriesId) return null
  try {
    const url = 'https://api.bls.gov/publicAPI/v2/timeseries/data/' + seriesId + '?startyear=2024&endyear=2024&registrationkey=' + process.env.BLS_API_KEY
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    const series = data?.Results?.series?.[0]?.data
    if (!series?.length) return null
    const latest = series[0]
    return { rate: parseFloat(latest.value), month: latest.periodName + ' ' + latest.year }
  } catch { return null }
}
