import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

const CACHE_TTL_DAYS = 30

async function fetchZillowHistorical(zip: string): Promise<any> {
  try {
    // Fetch metro-level ZHVI and ZORI from Zillow CSVs
    const [zhviRes, zoriRes] = await Promise.allSettled([
      fetch('https://files.zillowstatic.com/research/public_csvs/zhvi/Zip_zhvi_uc_sfrcondo_tier_0.33_0.67_sm_sa_month.csv', { signal: AbortSignal.timeout(15000) }),
      fetch('https://files.zillowstatic.com/research/public_csvs/zori/Zip_zori_uc_sfrcondomfr_sm_month.csv', { signal: AbortSignal.timeout(15000) }),
    ])

    const parseCSVForZip = async (res: Response, zipCode: string) => {
      const text = await res.text()
      const lines = text.split('\n')
      const headers = lines[0].split(',')
      for (const line of lines.slice(1)) {
        const cols = line.split(',')
        if (cols[2] === zipCode || cols[1] === zipCode) {
          const row: Record<string, string> = {}
          headers.forEach((h, i) => { row[h.trim()] = cols[i]?.trim() || '' })
          const dateCols = Object.keys(row).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && row[k]).sort()
          return dateCols.map(d => ({ date: d.slice(0, 7), value: parseFloat(row[d]) })).filter(x => !isNaN(x.value))
        }
      }
      return []
    }

    const parseCSVForUS = async (res: Response) => {
      const text = await res.text()
      const lines = text.split('\n')
      const headers = lines[0].split(',')
      for (const line of lines.slice(1)) {
        if (line.includes('United States') || line.includes('98765')) {
          const cols = line.split(',')
          const row: Record<string, string> = {}
          headers.forEach((h, i) => { row[h.trim()] = cols[i]?.trim() || '' })
          const dateCols = Object.keys(row).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && row[k]).sort()
          return dateCols.map(d => ({ date: d.slice(0, 7), value: parseFloat(row[d]) })).filter(x => !isNaN(x.value))
        }
      }
      return []
    }

    const zhviText = zhviRes.status === 'fulfilled' ? await zhviRes.value.text() : null
    const zoriText = zoriRes.status === 'fulfilled' ? await zoriRes.value.text() : null

    if (!zhviText && !zoriText) return null

    const parseForZip = (text: string, zipCode: string) => {
      const lines = text.split('\n')
      const headers = lines[0].split(',')
      for (const line of lines.slice(1)) {
        const cols = line.split(',')
        if (cols[2]?.trim() === zipCode) {
          const row: Record<string, string> = {}
          headers.forEach((h, i) => { row[h.trim()] = cols[i]?.trim() || '' })
          const dateCols = Object.keys(row).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && row[k]).sort()
          return dateCols.map(d => ({ date: d.slice(0, 7), value: parseFloat(row[d]) })).filter(x => !isNaN(x.value))
        }
      }
      return []
    }

    const parseForUS = (text: string) => {
      const lines = text.split('\n')
      const headers = lines[0].split(',')
      for (const line of lines.slice(1)) {
        if (line.includes('United States')) {
          const cols = line.split(',')
          const row: Record<string, string> = {}
          headers.forEach((h, i) => { row[h.trim()] = cols[i]?.trim() || '' })
          const dateCols = Object.keys(row).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && row[k]).sort()
          return dateCols.map(d => ({ date: d.slice(0, 7), value: parseFloat(row[d]) })).filter(x => !isNaN(x.value))
        }
      }
      return []
    }

    const value_history = zhviText ? parseForZip(zhviText, zip) : []
    const rent_history = zoriText ? parseForZip(zoriText, zip) : []
    const value_us = zhviText ? parseForUS(zhviText) : []
    const rent_us = zoriText ? parseForUS(zoriText) : []

    const calcGrowth = (arr: any[]) => {
      if (arr.length < 2) return 0
      return parseFloat(((arr[arr.length - 1].value / arr[0].value - 1) * 100).toFixed(1))
    }

    return {
      zip,
      value_history,
      rent_history,
      value_us,
      rent_us,
      value_total_local: calcGrowth(value_history),
      value_total_us: calcGrowth(value_us),
      rent_total_local: calcGrowth(rent_history),
      rent_total_us: calcGrowth(rent_us),
    }
  } catch {
    return null
  }
}

export async function GET(req: NextRequest) {
  const zip = req.nextUrl.searchParams.get('zip')
  if (!zip) return NextResponse.json({ error: 'zip required' }, { status: 400 })

  const admin = createAdminClient()

  // Check cache
  const { data: cached } = await admin
    .from('historical_cache')
    .select('*')
    .eq('zip', zip)
    .single()

  if (cached) {
    const age = (Date.now() - new Date(cached.cached_at).getTime()) / (1000 * 60 * 60 * 24)
    if (age < CACHE_TTL_DAYS) return NextResponse.json(cached)
  }

  // Fetch fresh
  const data = await fetchZillowHistorical(zip)
  if (!data) {
    return NextResponse.json({ zip, value_history: [], rent_history: [], value_us: [], rent_us: [], value_total_local: 0, value_total_us: 0, rent_total_local: 0, rent_total_us: 0 })
  }

  // Cache it
  await admin.from('historical_cache').upsert({ ...data, cached_at: new Date().toISOString() })

  return NextResponse.json(data)
}
