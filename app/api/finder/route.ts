import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getClient } from '@/lib/ai/market-report'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const { query } = await req.json()
  if (!query) return NextResponse.json({ error: 'Query required' }, { status: 400 })

  const admin = createAdminClient()

  // Auth and usage limit check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: userData } = await admin
      .from('users')
      .select('finder_used, finder_limit')
      .eq('id', user.id)
      .single()
    if (userData && userData.finder_used >= userData.finder_limit) {
      return NextResponse.json({ error: 'Market Finder limit reached. Please upgrade your plan.' }, { status: 403 })
    }
  }

  // Step 1: Ask Claude to extract filters from the query
  const client = getClient()
  const filterMsg = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 512,
    messages: [{
      role: 'user',
      content: `Extract search filters from this real estate market query. Return ONLY JSON.

Query: "${query}"

Return:
{
  "states": ["OH", "TX"] or null for any state (2-letter codes only),
  "min_value": number or null,
  "max_value": number or null,
  "min_rent": number or null,
  "max_rent": number or null,
  "min_yield": number or null,
  "max_yield": number or null,
  "min_yoy_pct": number or null,
  "ranked_by": "gross_yield" or "rent_growth" or "value_growth" or "affordability",
  "limit": 10
}`
    }],
  })

  let filters: any = { limit: 10, ranked_by: 'gross_yield' }
  try {
    const filterText = filterMsg.content[0].type === 'text' ? filterMsg.content[0].text : ''
    filters = { ...filters, ...JSON.parse(filterText.replace(/\`\`\`json|\`\`\`/g, '').trim()) }
  } catch {}

  // Step 2: Query zillow_cache with extracted filters
  let dbQuery = admin
    .from('zillow_cache')
    .select('zip, city, state, county, zhvi_value, zori_rent, zhvi_value_yoy_pct, zori_rent_yoy_pct')
    .not('city', 'is', null)
    .not('zhvi_value', 'is', null)
    .not('zori_rent', 'is', null)
    .gt('zhvi_value', 80000)
    .gt('zori_rent', 400)

  if (filters.states && filters.states.length > 0) {
    dbQuery = dbQuery.in('state', filters.states)
  }
  if (filters.min_value) dbQuery = dbQuery.gte('zhvi_value', filters.min_value)
  if (filters.max_value) dbQuery = dbQuery.lte('zhvi_value', filters.max_value)
  if (filters.min_rent) dbQuery = dbQuery.gte('zori_rent', filters.min_rent)
  if (filters.max_rent) dbQuery = dbQuery.lte('zori_rent', filters.max_rent)
  if (filters.min_yoy_pct) dbQuery = dbQuery.gte('zhvi_value_yoy_pct', filters.min_yoy_pct)

  const { data: matches } = await dbQuery.limit(200)
  if (!matches || matches.length === 0) {
    return NextResponse.json({ markets: [], summary: 'No markets found matching your criteria. Try broadening your search.' })
  }

  // Step 3: Score and rank
  const scored = matches
    .map((m: any) => ({
      ...m,
      gross_yield: m.zori_rent && m.zhvi_value
        ? parseFloat(((m.zori_rent * 12 / m.zhvi_value) * 100).toFixed(2)) : 0
    }))
    .filter((m: any) => {
      if (filters.min_yield && m.gross_yield < filters.min_yield) return false
      if (filters.max_yield && m.gross_yield > filters.max_yield) return false
      return m.gross_yield > 2 && m.gross_yield < 25
    })
    .sort((a: any, b: any) => {
      if (filters.ranked_by === 'rent_growth') return (b.zori_rent_yoy_pct ?? 0) - (a.zori_rent_yoy_pct ?? 0)
      if (filters.ranked_by === 'value_growth') return (b.zhvi_value_yoy_pct ?? 0) - (a.zhvi_value_yoy_pct ?? 0)
      if (filters.ranked_by === 'affordability') return (a.zhvi_value ?? 0) - (b.zhvi_value ?? 0)
      return b.gross_yield - a.gross_yield
    })
    .slice(0, filters.limit || 10)

  // Step 4: Ask Claude to summarise results
  const topMarkets = scored.slice(0, 5).map((m: any) =>
    `${m.city}, ${m.state} (${m.zip}): $${m.zhvi_value?.toLocaleString()} value, $${m.zori_rent}/mo rent, ${m.gross_yield}% yield, ${m.zhvi_value_yoy_pct ?? 0}% YoY`
  ).join('\n')

  const summaryMsg = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 512,
    messages: [{
      role: 'user',
      content: `A real estate investor asked: "${query}"

We found ${scored.length} matching markets. Top ${Math.min(scored.length, 5)}:
${topMarkets}

Write:
1. "summary": 2 sentences summarising what we found (mention the exact count: ${scored.length} markets) and why these markets match
2. "insight": 2 sentences of investment insight about these results — what pattern do you see?

Return ONLY JSON: { "summary": "...", "insight": "..." }`
    }],
  })

  let summary = '', insight = ''
  try {
    const summaryText = summaryMsg.content[0].type === 'text' ? summaryMsg.content[0].text : ''
    const parsed = JSON.parse(summaryText.replace(/\`\`\`json|\`\`\`/g, '').trim())
    summary = parsed.summary
    insight = parsed.insight
  } catch {}

  if (user) {
    await admin.rpc('increment_finder_used', { user_id: user.id })
    await admin.from('api_usage').insert({ user_id: user.id, endpoint: 'finder', zip: query })
  }
  return NextResponse.json({ markets: scored, summary, insight, ranked_by: filters.ranked_by, total: scored.length })
}
