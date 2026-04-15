import Stripe from 'stripe'
import { Plan } from '@/types'

export const getStripe = () => new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-03-25.dahlia' as any,
})

export const PLANS: Record<string, { name: Plan; priceId: string; amount: number }> = {
  starter: { name: 'starter', priceId: process.env.STRIPE_STARTER_PRICE_ID!, amount: 199 },
  growth:  { name: 'growth',  priceId: process.env.STRIPE_GROWTH_PRICE_ID!,  amount: 299 },
  pro:     { name: 'pro',     priceId: process.env.STRIPE_PRO_PRICE_ID!,     amount: 499 },
}

export async function createCheckoutSession(userId: string, email: string, plan: string, returnUrl: string) {
  const planConfig = PLANS[plan]
  if (!planConfig) throw new Error(`Invalid plan: ${plan}`)

  const session = await getStripe().checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    customer_email: email,
    line_items: [{ price: planConfig.priceId, quantity: 1 }],
    success_url: `${returnUrl}/dashboard/billing?success=true`,
    cancel_url: `${returnUrl}/dashboard/billing?cancelled=true`,
    metadata: { userId, plan },
  })

  return session
}

export async function createPortalSession(stripeCustomerId: string, returnUrl: string) {
  const session = await getStripe().billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${returnUrl}/dashboard/billing`,
  })
  return session
}
