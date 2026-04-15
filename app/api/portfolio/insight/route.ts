import { NextRequest, NextResponse } from 'next/server'
import { getClient } from '@/lib/ai/market-report'

export async function POST(req: NextRequest) {
  const { markets } = await req.json()
  if (!markets || markets.length < 2) {
    return NextResponse.json({ insight: null })
  }

  const summary = markets.map((m: any) => {
    const d = m.market
    if (!d) return null
    return `${d.city || m.zip} (${m.zip}, ${d.state}): value $${d.zhvi_value?.toLocaleString()}, rent $${d.zori_rent}/mo, yield ${d.gross_yield}%, vacancy ${d.vacancy_rate}%, value YoY ${d.zhvi_value_yoy_pct}%, walk score ${d.walk_score}, sentiment ${d.ai_sentiment || 'unknown'}`
  }).filter(Boolean).join('\n')

  const avgYield = (markets.filter((m: any) => m.market?.gross_yield).reduce((s: number, m: any) => s + (m.market.gross_yield ?? 0), 0) / markets.filter((m: any) => m.market?.gross_yield).length).toFixed(2)

  try {
    const client = getClient()
    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 600,
      messages: [{
        role: 'user',
        content: `You are a real estate portfolio analyst. Write a brief comparative analysis of these ${markets.length} tracked markets. Be specific with numbers. Return ONLY JSON.

PORTFOLIO (avg yield ${avgYield}%):
${summary}

Return:
{
  "headline": "One sharp sentence summarising the portfolio mix",
  "analysis": "3-4 sentences comparing the markets. Call out the best yield, best growth, highest risk, and make a clear recommendation about which market stands out for what purpose.",
  "best_yield": "City Name (zip) e.g. Columbus (43215)",
  "best_growth": "City Name (zip) e.g. Atlanta (30307)",
  "highest_risk": "City Name (zip) e.g. Columbus (43215)",
  "action": "One specific action the investor should consider based on this portfolio"
}`
      }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : ''
    const parsed = JSON.parse(text.replace(/\`\`\`json|\`\`\`/g, '').trim())
    return NextResponse.json(parsed)
  } catch (e) {
    console.error('Portfolio insight error:', e)
    return NextResponse.json({ insight: null })
  }
}
