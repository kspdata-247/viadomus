import { NextRequest, NextResponse } from 'next/server'
import { validateApiKey, incrementApiUsage } from '@/lib/api/middleware'
import { createAdminClient } from '@/lib/supabase/admin'
import { getClient } from '@/lib/ai/market-report'

export async function POST(req: NextRequest) {
  const { user, error } = await validateApiKey(req)
  if (error || !user) {
    return NextResponse.json({ error }, { status: 401 })
  }

  if (user.api_calls_search >= user.api_limit_search) {
    return NextResponse.json({
      error: `Monthly API limit reached (${user.api_limit_search} search calls/mo). Resets on the 1st.`
    }, { status: 429 })
  }

  const body = await req.json()
  const { query, limit = 10 } = body

  if (!query) {
    return NextResponse.json({ error: 'query is required' }, { status: 400 })
  }

  try {
    const admin = createAdminClient()
    const client = getClient()

    const filterMsg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 512,
      messages: [{
        role: 'user',
        content: `Extract search filters from this real estate market query. Return ONLY JSON.
Query: "${query}"
Return: { "states": ["OH"] or null, "min_yield": number or null, "max_yield": number or null, "min_value": number or null, "max_value": number or null, "min_rent": number or null, "max_rent": number or null, "ranked_by": "gross_yield"|"zori_rent"|"zhvi_value", "limit": number }`
      }],
    })

    let filters: any = { limit: Math.min(limit, 50), ranked_by: 'gross_yield' }
    try {
      const text = filterMsg.content[0].type === 'text' ? filterMsg.content[0].text : ''
      filters = { ...filters, ...JSON.parse(text.replace(/```json|```/g, '').trim()) }
    } catch {}

    let query_builder = admin.from('zillow_cache').select('zip, city, state, county, zhvi_value, zori_rent, zori_rent_yoy_pct, zhvi_value_yoy_pct')
    if (filters.states?.length) query_builder = query_builder.in('state', filters.states)
    if (filters.min_value) query_builder = query_builder.gte('zhvi_value', filters.min_value)
    if (filters.max_value) query_builder = query_builder.lte('zhvi_value', filters.max_value)
    if (filters.min_rent) query_builder = query_builder.gte('zori_rent', filters.min_rent)
    if (filters.max_rent) query_builder = query_builder.lte('zori_rent', filters.max_rent)

    const { data: rawMatches } = await query_builder
      .not('zori_rent', 'is', null)
      .not('zhvi_value', 'is', null)
      .order(filters.ranked_by === 'zori_rent' ? 'zori_rent' : 'zhvi_value', { ascending: false })
      .limit(200)

    // Calculate gross yield and filter/sort
    let matches = (rawMatches || []).map((m: any) => ({
      ...m,
      gross_yield: m.zori_rent && m.zhvi_value ? parseFloat(((m.zori_rent * 12 / m.zhvi_value) * 100).toFixed(2)) : null
    })).filter((m: any) => m.gross_yield !== null)

    if (filters.min_yield) matches = matches.filter((m: any) => m.gross_yield >= filters.min_yield)
    if (filters.max_yield) matches = matches.filter((m: any) => m.gross_yield <= filters.max_yield)

    matches = matches
      .sort((a: any, b: any) => b.gross_yield - a.gross_yield)
      .slice(0, filters.limit || 10)

    await incrementApiUsage(user.id, 'search')

    return NextResponse.json({
      markets: matches || [],
      total: matches?.length || 0,
      ranked_by: filters.ranked_by,
      _meta: { calls_used: user.api_calls_search + 1, calls_limit: user.api_limit_search }
    })
  } catch (err) {
    console.error('API search error:', err)
    return NextResponse.json({ error: 'Failed to search markets' }, { status: 500 })
  }
}
