export interface OSMAmenities {
  schools_count: number
  transit_stops: number
  restaurants: number
  parks: number
  hospitals: number
  lat: number
  lon: number
  city: string
  county: string
  state: string
}

async function getZipCoords(zip: string): Promise<{ lat: number; lon: number; city: string; county: string; state: string } | null> {
  try {
    const res = await fetch('https://nominatim.openstreetmap.org/search?postalcode=' + zip + '&country=US&format=json', {
      headers: { 'User-Agent': 'Viadomus/1.0' }
    })
    if (!res.ok) return null
    const data = await res.json()
    if (!data?.[0]) return null
    const parts = data[0].display_name.split(', ')
    return {
      lat: parseFloat(data[0].lat),
      lon: parseFloat(data[0].lon),
      city: parts[1] || '',
      county: parts[2] || '',
      state: parts[3] || '',
    }
  } catch { return null }
}

async function queryOverpass(lat: number, lon: number, r: number): Promise<Record<string, number>> {
  const query = '[out:json][timeout:30];(' +
    'node[amenity=school](around:' + r + ',' + lat + ',' + lon + ');' +
    'way[amenity=school](around:' + r + ',' + lat + ',' + lon + ');' +
    'node[highway=bus_stop](around:2000,' + lat + ',' + lon + ');' +
    'node[amenity=restaurant](around:' + r + ',' + lat + ',' + lon + ');' +
    'node[leisure=park](around:' + r + ',' + lat + ',' + lon + ');' +
    'node[amenity=hospital](around:' + r + ',' + lat + ',' + lon + ');' +
    ');out tags;'

  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: 'data=' + encodeURIComponent(query),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    signal: AbortSignal.timeout(32000),
  })

  const text = await res.text()
  if (!text.startsWith('{')) throw new Error('Overpass rate limited')
  const data = JSON.parse(text)
  const elements = data?.elements || []

  let schools = 0, transit = 0, restaurants = 0, parks = 0, hospitals = 0
  for (const el of elements) {
    const amenity = el.tags?.amenity
    const highway = el.tags?.highway
    const leisure = el.tags?.leisure
    if (amenity === 'school') schools++
    else if (highway === 'bus_stop') transit++
    else if (amenity === 'restaurant') restaurants++
    else if (amenity === 'hospital') hospitals++
    else if (leisure === 'park') parks++
  }
  return { schools, transit, restaurants, parks, hospitals }
}

export async function getOSMAmenities(zip: string): Promise<OSMAmenities | null> {
  const coords = await getZipCoords(zip)
  if (!coords) return null
  const { lat, lon } = coords

  try {
    const counts = await queryOverpass(lat, lon, 3000)
    return {
      schools_count: counts.schools,
      transit_stops: counts.transit,
      restaurants: counts.restaurants,
      parks: counts.parks,
      hospitals: counts.hospitals,
      ...coords
    }
  } catch {
    // Return coords even if amenity query fails
    return { schools_count: 0, transit_stops: 0, restaurants: 0, parks: 0, hospitals: 0, ...coords }
  }
}
