import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { renderPdf } from '@/lib/pdf/browser'
import { renderMarketHtml, marketHeaderFooter } from '@/lib/pdf/templates/market'
import { createAdminClient } from '@/lib/supabase/admin'
import type { ZipMarketSnapshot } from '@/types'

export const runtime = 'nodejs'
export const maxDuration = 30
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    // Auth
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll() {},
        },
      }
    )
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    // Check limit
    const admin = createAdminClient()
    const { data: profile, error: pErr } = await admin
      .from('users')
      .select('plan, pdf_exports_limit, pdf_exports_used')
      .eq('id', user.id)
      .single()
    if (pErr || !profile) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }
    const limit = profile.pdf_exports_limit ?? 0
    const used = profile.pdf_exports_used ?? 0
    if (used >= limit) {
      const msg =
        limit === 0
          ? 'PDF export limit reached. Upgrade to export market reports as PDF.'
          : `PDF export limit reached (${used}/${limit} this month). Upgrade for more exports.`
      return NextResponse.json({ error: msg }, { status: 403 })
    }

    // Parse body
    const body = (await req.json()) as { data?: ZipMarketSnapshot }
    const data = body?.data
    if (!data || !data.zip) {
      return NextResponse.json({ error: 'Missing market data' }, { status: 400 })
    }

    // Render
    const generatedAt = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
    const html = renderMarketHtml(data, generatedAt)
    const { footerHtml, headerHtml } = marketHeaderFooter(data, generatedAt)
    const pdf = await renderPdf(html, { footerHtml, headerHtml })

    // Increment counter only after successful render
    await admin
      .from('users')
      .update({ pdf_exports_used: used + 1 })
      .eq('id', user.id)

    const dateStr = new Date().toISOString().slice(0, 10)
    const filename = `viadomus-market-${data.zip}-${dateStr}.pdf`

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
        'X-PDF-Exports-Remaining': String(limit - used - 1),
      },
    })
  } catch (err) {
    console.error('[pdf/market] error:', err)
    const msg = err instanceof Error ? err.message : 'PDF generation failed'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
