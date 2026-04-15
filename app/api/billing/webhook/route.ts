import { NextRequest, NextResponse } from 'next/server'
import { getStripe } from '@/lib/billing/stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { PLAN_LIMITS, Plan } from '@/types'

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    return NextResponse.json({ error: 'Webhook signature failed' }, { status: 400 })
  }

  const admin = createAdminClient()

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as any
    const userId = session.metadata?.userId
    const plan = session.metadata?.plan as Plan

    if (userId && plan) {
      const limits = PLAN_LIMITS[plan]
      await admin.from('users').update({
        plan,
        stripe_customer_id: session.customer,
        reports_limit: limits.reports,
        deals_limit: limits.deals,
      }).eq('id', userId)

      await admin.from('subscriptions').insert({
        user_id: userId,
        stripe_subscription_id: session.subscription,
        stripe_customer_id: session.customer,
        plan,
        status: 'active',
      })
    }
  }

  if (event.type === 'customer.subscription.deleted') {
    const sub = event.data.object as any
    await admin.from('subscriptions').update({ status: 'cancelled' })
      .eq('stripe_subscription_id', sub.id)

    const { data } = await admin.from('subscriptions')
      .select('user_id').eq('stripe_subscription_id', sub.id).single()

    if (data) {
      const limits = PLAN_LIMITS['free']
      await admin.from('users').update({
        plan: 'free',
        reports_limit: limits.reports,
        deals_limit: limits.deals,
      }).eq('id', data.user_id)
    }
  }

  return NextResponse.json({ received: true })
}
// build trigger
