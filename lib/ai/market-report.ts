import Anthropic from '@anthropic-ai/sdk'
import { ZipMarketSnapshot, MarketReportAI, DealNarrativeAI } from '@/types'

const client = new Anthropic()

export async function generateMarketReport(zip: string, data: ZipMarketSnapshot): Promise<MarketReportAI> {
  const prompt = `You are a real estate market analyst. Analyze this market data for zip code ${zip} and return a JSON object only.

Market Data:
- Median sale price: ${data.median_sale_price ? '$' + data.median_sale_price.toLocaleString() : 'N/A'}
- Price change YoY: ${data.median_sale_price_yoy ? data.median_sale_price_yoy + '%' : 'N/A'}
- Median rent: ${data.median_rent ? '$' + data.median_rent : 'N/A'}
- Vacancy rate: ${data.vacancy_rate ? data.vacancy_rate + '%' : 'N/A'}
- Days on market: ${data.days_on_market ?? 'N/A'}
- Months supply: ${data.months_supply ?? 'N/A'}
- Renter %: ${data.renter_pct ? data.renter_pct + '%' : 'N/A'}
- Median household income: ${data.median_household_income ? '$' + data.median_household_income.toLocaleString() : 'N/A'}
- Mortgage rate: ${data.mortgage_rate ? data.mortgage_rate + '%' : 'N/A'}
- Zillow median rent (ZORI): ${data.zori_rent ? '$' + data.zori_rent.toLocaleString() : 'N/A'}
- Zillow rent trend YoY: ${data.zori_rent_yoy_pct !== undefined ? data.zori_rent_yoy_pct + '%' : 'N/A'}
- Zillow home value (ZHVI): ${data.zhvi_value ? '$' + data.zhvi_value.toLocaleString() : 'N/A'}
- Zillow home value trend YoY: ${data.zhvi_value_yoy_pct !== undefined ? data.zhvi_value_yoy_pct + '%' : 'N/A'}
- Investment score: ${data.investment_score ?? 'N/A'}/100

Return ONLY this JSON structure, no markdown, no explanation:
{
  "headline": "one punchy sentence summarizing the market",
  "sentiment": "bullish" or "neutral" or "bearish",
  "narrative": "3-4 sentence paragraph with specific data points, trends, and investment implications",
  "key_signals": ["signal 1", "signal 2", "signal 3", "signal 4"]
}`

  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const clean = text.replace(/```json|```/g, '').trim()
  return JSON.parse(clean) as MarketReportAI
}

export async function generateDealNarrative(
  address: string,
  purchasePrice: number,
  avmValue: number,
  estimatedRent: number,
  monthlyCashflow: number,
  capRate: number,
  cashOnCash: number,
): Promise<DealNarrativeAI> {
  const prompt = `You are a real estate investment analyst. Analyze this deal and return a JSON object only.

Property: ${address}
Purchase price: $${purchasePrice.toLocaleString()}
AVM value: $${avmValue.toLocaleString()}
Price vs value: ${((purchasePrice / avmValue - 1) * 100).toFixed(1)}%
Estimated monthly rent: $${estimatedRent.toLocaleString()}
Monthly cashflow: $${monthlyCashflow.toLocaleString()}
Cap rate: ${capRate.toFixed(2)}%
Cash-on-cash return: ${cashOnCash.toFixed(2)}%

Return ONLY this JSON structure, no markdown, no explanation:
{
  "summary": "2-3 sentence deal summary with specific numbers",
  "risks": ["risk 1", "risk 2", "risk 3"],
  "recommendation": "buy" or "pass" or "negotiate"
}`

  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 512,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const clean = text.replace(/```json|```/g, '').trim()
  return JSON.parse(clean) as DealNarrativeAI
}
