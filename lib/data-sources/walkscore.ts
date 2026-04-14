export interface WalkScoreData {
  walk_score: number
  walk_description: string
  transit_score: number
  transit_description: string
  transit_summary: string
  bike_score: number
  bike_description: string
}

export async function getWalkScore(zip: string, lat: number, lon: number): Promise<WalkScoreData | null> {
  try {
    const url = 'https://api.walkscore.com/score?format=json&address=' + zip + '&lat=' + lat + '&lon=' + lon + '&transit=1&bike=1&wsapikey=' + process.env.WALKSCORE_API_KEY
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    if (data.status !== 1) return null
    return {
      walk_score: data.walkscore,
      walk_description: data.description,
      transit_score: data.transit?.score ?? 0,
      transit_description: data.transit?.description ?? '',
      transit_summary: data.transit?.summary ?? '',
      bike_score: data.bike?.score ?? 0,
      bike_description: data.bike?.description ?? '',
    }
  } catch { return null }
}
