import { NextResponse } from 'next/server'

export async function GET() {
  const FRED_KEY = process.env.FRED_API_KEY

  const [mortgageRes, permitRes] = await Promise.allSettled([
    fetch('https://api.stlouisfed.org/fred/series/observations?series_id=MORTGAGE30US&api_key=' + FRED_KEY + '&file_type=json&sort_order=desc&limit=52&frequency=m'),
    fetch('https://api.stlouisfed.org/fred/series/observations?series_id=PERMIT&api_key=' + FRED_KEY + '&file_type=json&sort_order=desc&limit=13'),
  ])

  let mortgage_history: any[] = []
  let permit_history: any[] = []

  if (mortgageRes.status === 'fulfilled') {
    const data = await mortgageRes.value.json()
    mortgage_history = (data?.observations || [])
      .filter((o: any) => o.value !== '.')
      .slice(0, 12)
      .reverse()
      .map((o: any) => ({
        date: o.date.substring(0, 7),
        value: parseFloat(parseFloat(o.value).toFixed(2))
      }))
  }

  if (permitRes.status === 'fulfilled') {
    const data = await permitRes.value.json()
    permit_history = (data?.observations || [])
      .filter((o: any) => o.value !== '.')
      .slice(0, 12)
      .reverse()
      .map((o: any) => ({
        date: o.date.substring(0, 7),
        value: parseFloat(parseFloat(o.value).toFixed(1))
      }))
  }

  return NextResponse.json({ mortgage_history, permit_history })
}
