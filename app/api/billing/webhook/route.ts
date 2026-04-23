import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { stripe, priceIdToPlan } from '@/lib/billing/stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { PLAN_LIMITS } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Stripe webhook — updates users.plan, limits, subscription state on lifecycle events.
// Events handled:
//   - customer.subscription.created   → set plan from price ID, sync limits
//   - customer.subscription.updated   → upgrades/downgrades/cancel-at-period-end toggles
//   - customer.subscription.deleted   → revert to free plan
//   - invoice.payment_failed          → mark subscription_status='past_due'
//   - invoice.paid                    → confirm active (handles trial-ending and renewals)

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')
  if (!sig) return NextResponse.json({ error: 'Missing signature' }, { status: 400 })

  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret || secret.startsWith('whsec_placeholder')) {
    console.error('[webhook] STRIPE_WEBHOOK_SECRET not configured')
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret)
  } catch (err: any) {
    console.error('[webhook] signature verification failed:', err?.message)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const admin = createAdminClient()

  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        await syncSubscriptionToUser(admin, sub)
        break
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        await revertUserToFree(admin, sub)
        break
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        const subId = (invoice as any).subscription as string | undefined
        if (subId) {
          await admin
            .from('users')
            .update({ subscription_status: 'past_due' })
            .eq('stripe_subscription_id', subId)
        }
        break
      }
      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice
        const subId = (invoice as any).subscription as string | undefined
        if (subId) {
          // Confirm we're active — this catches trial-ending and renewal events
          const sub = await stripe.subscriptions.retrieve(subId)
          await syncSubscriptionToUser(admin, sub)
        }
        break
      }
      default:
        // Unhandled event types are fine — just acknowledge
        break
    }
    return NextResponse.json({ received: true })
  } catch (err: any) {
    console.error(`[webhook] error handling ${event.type}:`, err?.message || err)
    return NextResponse.json({ error: 'Handler error' }, { status: 500 })
  }
}

/**
 * Sync a Stripe subscription object to the corresponding user row.
 * Source of truth = Stripe. We mirror into users table.
 */
async function syncSubscriptionToUser(admin: ReturnType<typeof createAdminClient>, sub: Stripe.Subscription) {
  const priceId = sub.items.data[0]?.price.id
  if (!priceId) {
    console.error('[webhook] subscription has no price:', sub.id)
    return
  }

  console.log('[webhook] syncSubscriptionToUser', { subId: sub.id, priceId, status: sub.status, metadata: sub.metadata })

  const planInfo = priceIdToPlan(priceId)
  if (!planInfo) {
    console.error('[webhook] unknown price ID:', priceId, 'configured:', {
      a_m: process.env.STRIPE_PRICE_ANALYST_MONTHLY,
      a_a: process.env.STRIPE_PRICE_ANALYST_ANNUAL,
      e_m: process.env.STRIPE_PRICE_EXECUTIVE_MONTHLY,
      e_a: process.env.STRIPE_PRICE_EXECUTIVE_ANNUAL,
    })
    return
  }

  // Find the user — either by user_id in subscription metadata, or by stripe_customer_id
  const userId = sub.metadata?.user_id
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id

  let targetUserId = userId
  if (!targetUserId) {
    const { data: u } = await admin.from('users').select('id').eq('stripe_customer_id', customerId).single()
    targetUserId = u?.id
  }
  if (!targetUserId) {
    console.error('[webhook] cannot find user for subscription:', sub.id, 'customerId:', customerId)
    return
  }

  console.log('[webhook] updating user', { targetUserId, planInfo, status: sub.status })

  const limits = PLAN_LIMITS[planInfo.plan]
  // Subscription status mapping: 'active' or 'trialing' = full access.
  // 'past_due', 'unpaid', 'canceled', 'incomplete', 'incomplete_expired' = restricted.
  const isActive = sub.status === 'active' || sub.status === 'trialing'
  const effectivePlan = isActive ? planInfo.plan : 'free'
  const effectiveLimits = isActive ? limits : PLAN_LIMITS.free

  const { error } = await admin
    .from('users')
    .update({
      plan: effectivePlan,
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
      stripe_price_id: priceId,
      subscription_status: sub.status,
      subscription_current_period_end: (() => {
        const item = sub.items.data[0] as any
        const ts = item?.current_period_end ?? (sub as any).current_period_end
        return ts ? new Date(ts * 1000).toISOString() : null
      })(),
      subscription_cancel_at_period_end: sub.cancel_at_period_end ?? false,
      reports_limit: effectiveLimits.reports_limit,
      deals_limit: effectiveLimits.deals_limit,
      finder_limit: effectiveLimits.finder_limit,
      portfolio_limit: effectiveLimits.portfolio_limit,
      pdf_exports_limit: effectiveLimits.pdf_exports_limit,
    })
    .eq('id', targetUserId)

  if (error) {
    console.error('[webhook] user update failed:', error.message)
    throw error
  }
  console.log('[webhook] user synced successfully', { targetUserId, plan: effectivePlan })
}

/**
 * Subscription deleted — revert user to free plan.
 */
async function revertUserToFree(admin: ReturnType<typeof createAdminClient>, sub: Stripe.Subscription) {
  const free = PLAN_LIMITS.free
  const { error } = await admin
    .from('users')
    .update({
      plan: 'free',
      stripe_subscription_id: null,
      stripe_price_id: null,
      subscription_status: 'canceled',
      subscription_cancel_at_period_end: false,
      reports_limit: free.reports_limit,
      deals_limit: free.deals_limit,
      finder_limit: free.finder_limit,
      portfolio_limit: free.portfolio_limit,
      pdf_exports_limit: free.pdf_exports_limit,
      // Keep stripe_customer_id — user might re-subscribe later
      // Keep subscription_current_period_end so UI can show "your access ended on X"
    })
    .eq('stripe_subscription_id', sub.id)

  if (error) {
    console.error('[webhook] revert to free failed:', error.message)
    throw error
  }
}
