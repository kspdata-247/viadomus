const CENSUS_BASE = 'https://api.census.gov/data'

export async function getCensusHousingData(zip: string) {
  const variables = [
    'B01003_001E', // total population
    'B01002_001E', // median age
    'B25058_001E', // median contract rent
    'B25061_001E', // rent asked (vacant)
    'B25003_001E', // total occupied
    'B25003_003E', // renter occupied
    'B25002_003E', // vacant units
    'B25002_001E', // total units
    'B19013_001E', // median household income
    'B25070_010E', // rent burden 50%+
    'B25070_001E', // rent burden total
    'B25031_001E', // median rent all
    'B25031_002E', // median rent studio
    'B25031_003E', // median rent 1 bed
    'B25031_004E', // median rent 2 bed
    'B25031_005E', // median rent 3 bed
    'B25031_006E', // median rent 4 bed
  ].join(',')

  const url = `${CENSUS_BASE}/2022/acs/acs5?get=${variables}&for=zip%20code%20tabulation%20area:${zip}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Census error: ${res.status}`)
  const data = await res.json()
  if (!data[1]) return null

  const [headers, values] = data
  const row: Record<string, number> = {}
  headers.forEach((h: string, i: number) => { row[h] = parseFloat(values[i]) || 0 })

  const totalUnits = row['B25002_001E'] || 1
  const vacantUnits = row['B25002_003E'] || 0
  const totalOccupied = row['B25003_001E'] || 1
  const renterOccupied = row['B25003_003E'] || 0
  const rentBurdenTotal = row['B25070_001E'] || 1
  const rentBurden50 = row['B25070_010E'] || 0

  return {
    population: Math.round(row['B01003_001E']),
    median_age: row['B01002_001E'],
    median_rent: row['B25058_001E'] > 0 ? row['B25058_001E'] : undefined,
    median_rent_studio: row['B25031_002E'] > 0 ? row['B25031_002E'] : undefined,
    median_rent_1bed: row['B25031_003E'] > 0 ? row['B25031_003E'] : undefined,
    median_rent_2bed: row['B25031_004E'] > 0 ? row['B25031_004E'] : undefined,
    median_rent_3bed: row['B25031_005E'] > 0 ? row['B25031_005E'] : undefined,
    median_rent_4bed: row['B25031_006E'] > 0 ? row['B25031_006E'] : undefined,
    vacancy_rate: parseFloat(((vacantUnits / totalUnits) * 100).toFixed(1)),
    renter_pct: parseFloat(((renterOccupied / totalOccupied) * 100).toFixed(1)),
    median_household_income: row['B19013_001E'],
    rent_burden_pct: parseFloat(((rentBurden50 / rentBurdenTotal) * 100).toFixed(1)),
  }
}
