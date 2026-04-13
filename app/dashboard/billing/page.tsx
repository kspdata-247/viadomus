'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Check } from 'lucide-react'

const plans = [
  { id: 'free',    name: 'Free',    price: 0,   features: ['3 market reports/mo', '1 deal analysis/mo', 'Basic data only'] },
  { id: 'starter', name: 'Starter', price: 199, features: ['30 market reports/mo', '15 deal analyses/mo', 'Full AI narratives', 'Email delivery'] },
  { id: 'growth',  name: 'Growth',  price: 299, features: ['100 market reports/mo', '50 deal analyses/mo', 'Portfolio tracking', 'Market alerts'] },
  { id: 'pro',     name: 'Pro',     price: 499, features: ['Unlimited reports', 'Unlimited deals', 'White-label reports', 'API access', 'Priority support'] },
]

export default function BillingPage() {
  const [loading, setLoading] = useState<string | null>(null)

  async function handleUpgrade(planId: string) {
    if (planId === 'free') return
    setLoading(planId)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId }),
      })
      const { url } = await res.json()
      if (url) window.location.href = url
    } catch { alert('Failed to start checkout. Please try again.') }
    finally { setLoading(null) }
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-stone-900 mb-1">Billing & Plans</h1>
        <p className="text-stone-500 text-sm">Upgrade to unlock more reports and deal analyses</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {plans.map(plan => (
          <Card key={plan.id} className={plan.id === 'starter' ? 'border-[#c2622a] ring-1 ring-[#c2622a]/20' : ''}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle>{plan.name}</CardTitle>
                {plan.id === 'starter' && (
                  <span className="text-xs bg-[#c2622a] text-white px-2 py-0.5 rounded-full">Popular</span>
                )}
              </div>
              <div className="mt-2">
                <span className="text-3xl font-bold">${plan.price}</span>
                {plan.price > 0 && <span className="text-stone-500 text-sm">/mo</span>}
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 mb-4">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm text-stone-600">
                    <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                variant={plan.id === 'starter' ? 'primary' : 'secondary'}
                className="w-full"
                disabled={plan.id === 'free'}
                loading={loading === plan.id}
                onClick={() => handleUpgrade(plan.id)}
              >
                {plan.id === 'free' ? 'Current' : `Upgrade to ${plan.name}`}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
