import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createPortalSession } from '@/lib/billing/stripe'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Create a Stripe Customer Portal session for the current user.
 * The portal handles upgrades, downgrades, cancellations, payment method changes,
 * and invoice history — all hosted by Stripe.
 */
export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('users')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()

  if (!profile?.stripe_customer_id) {
    return NextResponse.json(
      { error: 'No Stripe customer on file. Subscribe to a plan first.' },
      { status: 400 }
    )
  }

  try {
    const session = await createPortalSession({
      customerId: profile.stripe_customer_id,
      returnUrl: process.env.NEXT_PUBLIC_APP_URL || 'https://viadomus.io',
    })
    return NextResponse.json({ url: session.url })
  } catch (err: any) {
    console.error('[billing/portal] error:', err?.message || err)
    return NextResponse.json({ error: 'Failed to open billing portal' }, { status: 500 })
  }
}
