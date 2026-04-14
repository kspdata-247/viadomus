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

async function queryOverpass(query: string): Promise<number> {
  try {
    const body = 'data=' + encodeURIComponent(query)
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    if (!res.ok) return 0
    const data = await res.json()
    return parseInt(data?.elements?.[0]?.tags?.total || '0')
  } catch { return 0 }
}

export async function getOSMAmenities(zip: string): Promise<OSMAmenities | null> {
  const coords = await getZipCoords(zip)
  if (!coords) return null
  const { lat, lon } = coords
  const r = 3000
  const [schools, transit, restaurants, parks, hospitals] = await Promise.all([
    queryOverpass('[out:json];node[amenity=school](around:' + r + ',' + lat + ',' + lon + ');out count;'),
    queryOverpass('[out:json];node[highway=bus_stop](around:1500,' + lat + ',' + lon + ');out count;'),
    queryOverpass('[out:json];node[amenity=restaurant](around:' + r + ',' + lat + ',' + lon + ');out count;'),
    queryOverpass('[out:json];node[leisure=park](around:' + r + ',' + lat + ',' + lon + ');out count;'),
    queryOverpass('[out:json];node[amenity=hospital](around:' + r + ',' + lat + ',' + lon + ');out count;'),
  ])
  return { schools_count: schools, transit_stops: transit, restaurants, parks, hospitals, lat, lon, city: coords.city, county: coords.county, state: coords.state }
}
