import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { text } = await req.json()
  if (!text?.trim()) return NextResponse.json({ error: 'No text provided' }, { status: 400 })

  // If it looks like a URL, fetch the page content first
  let content = text
  if (text.trim().startsWith('http')) {
    try {
      const res = await fetch(text.trim(), {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Viadomus/1.0)' },
        signal: AbortSignal.timeout(8000),
      })
      if (res.ok) {
        const html = await res.text()
        // Strip HTML tags and collapse whitespace
        content = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 8000)
      } else {
        return NextResponse.json({ error: 'Zillow, Redfin and Realtor.com block automated access. Please copy and paste the listing text directly instead.' }, { status: 400 })
      }
    } catch {
      return NextResponse.json({ error: 'Could not reach that URL. Please paste the listing text directly instead.' }, { status: 400 })
    }
  }

  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      messages: [{
        role: 'user',
        content: `Extract real estate investment property details from this listing text. Return ONLY a JSON object with these fields (use null for any missing values):

{
  "address": "full property address or null",
  "purchase_price": number or null,
  "bedrooms": number or null,
  "bathrooms": number or null,
  "sqft": number or null,
  "property_type": "single_family|condo|multi_family|townhouse or null",
  "year_built": number or null,
  "hoa_monthly": number or null,
  "property_tax_annual": number or null
}

If this text does not appear to be a real estate property listing (e.g. it's a rental listing, news article, or unrelated content), return:
{"error": "This doesn't appear to be a property for sale listing. Please paste a property listing with an address and purchase price."}

Text to extract from:
${content}`
      }]
    })

    const raw = message.content[0].type === 'text' ? message.content[0].text : ''
    const clean = raw.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(clean)

    if (parsed.error) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }

    if (!parsed.address && !parsed.purchase_price) {
      return NextResponse.json({ error: 'Could not extract property details. Please make sure the listing includes an address and price.' }, { status: 400 })
    }

    return NextResponse.json(parsed)
  } catch {
    return NextResponse.json({ error: 'Failed to extract details. Please paste the listing text directly.' }, { status: 500 })
  }
}
