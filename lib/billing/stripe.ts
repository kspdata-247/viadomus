import Stripe from 'stripe'
import { Plan } from '@/types'

export const getStripe = () => new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-03-25.dahlia' as any,
})

export const PLANS: Record<string, { name: Plan; priceId: string; amount: number }> = {
  analyst: { name: 'analyst', priceId: process.env.STRIPE_ANALYST_PRICE_ID!, amount: 89 },
  pro:     { name: 'pro',     priceId: process.env.STRIPE_PRO_PRICE_ID!,     amount: 149 },
}

export async function createCheckoutSession(userId: string, email: string, plan: string, billing: 'monthly' | 'annual' = 'monthly', returnUrl: string) {
  const planConfig = PLANS[plan]
  if (!planConfig) throw new Error('Invalid plan: ' + plan)
  const session = await getStripe().checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    customer_email: email,
    line_items: [{ price: planConfig.priceId, quantity: 1 }],
    success_url: returnUrl + '/dashboard/billing?success=true',
    cancel_url: returnUrl + '/dashboard/billing?cancelled=true',
    metadata: { userId, plan },
  })
  return session
}

export async function createPortalSession(stripeCustomerId: string, returnUrl: string) {
  const session = await getStripe().billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: returnUrl + '/dashboard/billing',
  })
  return session
}
