const ZIP_PREFIX_TO_STATE: Record<string, string> = {
  '35': 'AL', '36': 'AL', '99': 'AK', '85': 'AZ', '86': 'AZ',
  '71': 'AR', '72': 'AR', '90': 'CA', '91': 'CA', '92': 'CA',
  '93': 'CA', '94': 'CA', '95': 'CA', '80': 'CO', '81': 'CO',
  '06': 'CT', '19': 'DE', '32': 'FL', '33': 'FL', '34': 'FL',
  '30': 'GA', '31': 'GA', '83': 'ID', '60': 'IL', '61': 'IL',
  '62': 'IL', '46': 'IN', '47': 'IN', '50': 'IA', '51': 'IA',
  '52': 'IA', '66': 'KS', '67': 'KS', '40': 'KY', '41': 'KY',
  '42': 'KY', '70': 'LA', '04': 'ME', '20': 'MD', '21': 'MD',
  '01': 'MA', '02': 'MA', '48': 'MI', '49': 'MI', '55': 'MN',
  '56': 'MN', '38': 'MS', '39': 'MS', '63': 'MO', '64': 'MO',
  '65': 'MO', '59': 'MT', '68': 'NE', '69': 'NE', '88': 'NV',
  '89': 'NV', '07': 'NJ', '08': 'NJ', '87': 'NM', '10': 'NY',
  '11': 'NY', '12': 'NY', '13': 'NY', '14': 'NY', '27': 'NC',
  '28': 'NC', '58': 'ND', '43': 'OH', '44': 'OH', '45': 'OH',
  '73': 'OK', '74': 'OK', '97': 'OR', '15': 'PA', '16': 'PA',
  '17': 'PA', '18': 'PA', '29': 'SC', '57': 'SD', '37': 'TN',
  '75': 'TX', '76': 'TX', '77': 'TX', '78': 'TX', '79': 'TX',
  '84': 'UT', '05': 'VT', '22': 'VA', '23': 'VA', '24': 'VA',
  '98': 'WA', '25': 'WV', '26': 'WV', '53': 'WI', '54': 'WI',
  '82': 'WY',
}

export interface CrimeData {
  violent_crime_rate: number
  property_crime_rate: number
  state: string
  year: string
}

function getStateFromZip(zip: string): string | null {
  const prefix = zip.substring(0, 2)
  return ZIP_PREFIX_TO_STATE[prefix] || null
}

async function fetchCrimeRate(state: string, offenseType: string): Promise<number | null> {
  try {
    const url = 'https://api.usa.gov/crime/fbi/cde/summarized/state/' + state + '/' + offenseType + '?from=01-2022&to=12-2022&API_KEY=' + process.env.FBI_API_KEY
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    const rates = data?.offenses?.rates
    if (!rates) return null
    const stateKey = Object.keys(rates).find((k: string) => k.includes('Offenses') && !k.includes('Clearance'))
    if (!stateKey) return null
    const values = Object.values(rates[stateKey] as Record<string, number>)
    const avg = values.reduce((a: number, b: unknown) => a + (b as number), 0) / values.length
    return parseFloat(avg.toFixed(1))
  } catch { return null }
}

export async function getCrimeData(zip: string): Promise<CrimeData | null> {
  const state = getStateFromZip(zip)
  if (!state) return null

  const [violent, property] = await Promise.allSettled([
    fetchCrimeRate(state, 'violent-crime'),
    fetchCrimeRate(state, 'property-crime'),
  ])

  return {
    violent_crime_rate: violent.status === 'fulfilled' ? violent.value ?? 0 : 0,
    property_crime_rate: property.status === 'fulfilled' ? property.value ?? 0 : 0,
    state,
    year: '2022',
  }
}
