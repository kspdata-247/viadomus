import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  createCheckoutSession,
  getOrCreateCustomer,
  Cadence,
} from '@/lib/billing/stripe'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const plan = body.plan as 'analyst' | 'pro' | undefined
  const cadence = (body.cadence || body.billing) as Cadence | undefined
  if (plan !== 'analyst' && plan !== 'pro') {
    return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
  }
  if (cadence !== 'monthly' && cadence !== 'annual') {
    return NextResponse.json({ error: 'Invalid cadence' }, { status: 400 })
  }

  // Fetch current stripe_customer_id (if any) so we can reuse it
  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('users')
    .select('email, stripe_customer_id, stripe_subscription_id')
    .eq('id', user.id)
    .single()

  const email = profile?.email || user.email!

  // If user has an active subscription, they should use the billing portal, not a new checkout
  if (profile?.stripe_subscription_id) {
    return NextResponse.json(
      { error: 'You already have an active subscription. Use the billing portal to change plans.' },
      { status: 400 }
    )
  }

  try {
    const customerId = await getOrCreateCustomer({
      userId: user.id,
      email,
      existingCustomerId: profile?.stripe_customer_id,
    })

    // Persist customer_id immediately so subsequent visits reuse it
    if (!profile?.stripe_customer_id) {
      await admin.from('users').update({ stripe_customer_id: customerId }).eq('id', user.id)
    }

    const session = await createCheckoutSession({
      userId: user.id,
      email,
      plan,
      cadence,
      customerId,
      returnUrl: process.env.NEXT_PUBLIC_APP_URL || 'https://viadomus.io',
    })

    return NextResponse.json({ url: session.url })
  } catch (err: any) {
    console.error('[billing/checkout] error:', err?.message || err)
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 })
  }
}
