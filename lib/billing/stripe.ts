import Stripe from 'stripe'
import { Plan } from '@/types'

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not set')
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2026-03-25.dahlia',
  typescript: true,
  appInfo: { name: 'Viadomus', version: '1.0.0' },
})

// Back-compat helper: some existing routes import getStripe()
export const getStripe = () => stripe

export type Cadence = 'monthly' | 'annual'

/**
 * Map Stripe price IDs (env vars) to internal plan + cadence.
 * Returns null if unrecognized.
 */
export function priceIdToPlan(priceId: string): { plan: 'analyst' | 'pro'; cadence: Cadence } | null {
  const map: Record<string, { plan: 'analyst' | 'pro'; cadence: Cadence }> = {
    [process.env.STRIPE_PRICE_ANALYST_MONTHLY!]: { plan: 'analyst', cadence: 'monthly' },
    [process.env.STRIPE_PRICE_ANALYST_ANNUAL!]:  { plan: 'analyst', cadence: 'annual' },
    [process.env.STRIPE_PRICE_EXECUTIVE_MONTHLY!]: { plan: 'pro', cadence: 'monthly' },
    [process.env.STRIPE_PRICE_EXECUTIVE_ANNUAL!]:  { plan: 'pro', cadence: 'annual' },
  }
  return map[priceId] || null
}

/**
 * Reverse lookup: given plan + cadence, return the Stripe Price ID.
 */
export function planToPriceId(plan: 'analyst' | 'pro', cadence: Cadence): string | null {
  const env: Record<string, string | undefined> = {
    'analyst-monthly': process.env.STRIPE_PRICE_ANALYST_MONTHLY,
    'analyst-annual': process.env.STRIPE_PRICE_ANALYST_ANNUAL,
    'pro-monthly': process.env.STRIPE_PRICE_EXECUTIVE_MONTHLY,
    'pro-annual': process.env.STRIPE_PRICE_EXECUTIVE_ANNUAL,
  }
  return env[`${plan}-${cadence}`] || null
}

/**
 * Create or reuse a Stripe Customer for this user.
 * Safe to call repeatedly — we dedupe by stripe_customer_id on users table.
 */
export async function getOrCreateCustomer(opts: {
  userId: string
  email: string
  existingCustomerId?: string | null
}): Promise<string> {
  if (opts.existingCustomerId) {
    // Verify it still exists on Stripe (they can be deleted manually by admins)
    try {
      const existing = await stripe.customers.retrieve(opts.existingCustomerId)
      if (!('deleted' in existing) || !existing.deleted) {
        return opts.existingCustomerId
      }
    } catch {
      // Customer not found on Stripe — fall through to create a new one
    }
  }
  const customer = await stripe.customers.create({
    email: opts.email,
    metadata: { user_id: opts.userId },
  })
  return customer.id
}

/**
 * Create a checkout session for a new subscription.
 * Handles both monthly and annual cadence.
 */
export async function createCheckoutSession(opts: {
  userId: string
  email: string
  plan: 'analyst' | 'pro'
  cadence: Cadence
  customerId: string
  returnUrl: string
}): Promise<Stripe.Checkout.Session> {
  const priceId = planToPriceId(opts.plan, opts.cadence)
  if (!priceId) throw new Error(`No price ID configured for ${opts.plan}-${opts.cadence}`)

  return stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: opts.customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${opts.returnUrl}/dashboard/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${opts.returnUrl}/dashboard/billing?cancelled=true`,
    // Stripe sends these back on the subscription object — used by webhook for auditing
    subscription_data: {
      metadata: {
        user_id: opts.userId,
        plan: opts.plan,
        cadence: opts.cadence,
      },
    },
    // Protects against duplicate submissions
    client_reference_id: opts.userId,
    // Allow promotion codes
    allow_promotion_codes: true,
  })
}

/**
 * Create a billing portal session — Stripe's hosted UI for upgrade/downgrade/cancel.
 */
export async function createPortalSession(opts: {
  customerId: string
  returnUrl: string
}): Promise<Stripe.BillingPortal.Session> {
  return stripe.billingPortal.sessions.create({
    customer: opts.customerId,
    return_url: `${opts.returnUrl}/dashboard/billing`,
  })
}
