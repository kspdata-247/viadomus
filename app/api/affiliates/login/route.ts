import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const { email } = await req.json()
  if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })

  const admin = createAdminClient()
  const { data: affiliate } = await admin
    .from('affiliates')
    .select('id, status')
    .eq('email', email)
    .single()

  if (!affiliate) {
    return NextResponse.json({ error: 'No affiliate account found with this email. Apply at viadomus.io/affiliates' }, { status: 404 })
  }

  if (affiliate.status === 'pending') {
    return NextResponse.json({ error: 'Your application is still under review. We\'ll email you when approved.' }, { status: 403 })
  }

  if (affiliate.status === 'rejected' || affiliate.status === 'paused') {
    return NextResponse.json({ error: 'Your affiliate account is not active. Contact affiliates@viadomus.io' }, { status: 403 })
  }

  // Send magic link via Supabase
  const supabase = await createClient()
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://viadomus.vercel.app'
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteUrl}/affiliates/dashboard` }
  })

  if (error) return NextResponse.json({ error: 'Failed to send login link.' }, { status: 500 })

  return NextResponse.json({ success: true })
}
