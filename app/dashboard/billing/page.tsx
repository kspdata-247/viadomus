'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Check, X, Infinity } from 'lucide-react'

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    priceAnnual: 0,
    description: 'Get a feel for the platform',
    highlight: false,
    features: [
      { text: 'National market overview', included: true },
      { text: '1 market report per month', included: true },
      { text: '1 deal analysis per month', included: true },
      { text: 'Market Finder (1 search/mo)', included: true },
      { text: 'Portfolio tracker', included: false },
      { text: 'Historical charts', included: false },
      { text: 'PDF export', included: false },
      { text: 'API access', included: false },
    ],
  },
  {
    id: 'analyst',
    name: 'Analyst',
    price: 89,
    priceAnnual: 71,
    description: 'For active investors evaluating markets',
    highlight: true,
    features: [
      { text: 'National market overview', included: true },
      { text: '25 market reports per month', included: true },
      { text: '15 deal analyses per month', included: true },
      { text: 'Market Finder (10 searches/mo)', included: true },
      { text: 'Portfolio tracker (up to 5 markets)', included: true },
      { text: 'Historical charts', included: true },
      { text: 'PDF export', included: false },
      { text: 'API access', included: false },
    ],
  },
  {
    id: 'pro',
    name: 'Executive',
    price: 149,
    priceAnnual: 119,
    description: 'For serious investors who need everything',
    highlight: false,
    features: [
      { text: 'National market overview', included: true },
      { text: 'Unlimited market reports', included: true },
      { text: 'Unlimited deal analyses', included: true },
      { text: 'Market Finder (unlimited)', included: true },
      { text: 'Portfolio tracker (up to 20 markets)', included: true },
      { text: 'Historical charts', included: true },
      { text: 'PDF export', included: true },
      { text: 'API access', included: true },
    ],
  },
]

export default function BillingPage() {
  const [user, setUser] = useState<any>(null)
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly')
  const [loading, setLoading] = useState(true)
  const [upgrading, setUpgrading] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single()
      setUser(data)
      setLoading(false)
    }
    fetchUser()
  }, [])

  const currentPlan = user?.plan || 'free'
  const planOrder = ['free', 'analyst', 'pro']

  const getButtonState = (planId: string) => {
    if (planId === currentPlan) return { label: 'Current plan', disabled: true }
    if (planOrder.indexOf(planId) > planOrder.indexOf(currentPlan)) return { label: 'Upgrade', disabled: false }
    return { label: 'Downgrade', disabled: false }
  }

  async function handlePlanChange(planId: string) {
    if (planId === currentPlan) return
    setUpgrading(planId)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId, billing }),
      })
      const { url } = await res.json()
      if (url) window.location.href = url
    } catch {
      alert('Failed to start checkout. Please try again.')
    } finally {
      setUpgrading(null)
    }
  }

  async function handleCancel() {
    setCancelling(true)
    try {
      const res = await fetch('/api/billing/cancel', { method: 'POST' })
      if (res.ok) {
        setShowCancelConfirm(false)
        window.location.reload()
      } else {
        alert('Failed to cancel. Please try again or contact support.')
      }
    } catch {
      alert('Failed to cancel. Please try again or contact support.')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const reportsLimit = user?.reports_limit ?? 1
  const dealsLimit = user?.deals_limit ?? 1
  const finderLimit = user?.finder_limit ?? 1
  const reportsUsed = user?.reports_used ?? 0
  const dealsUsed = user?.deals_used ?? 0
  const finderUsed = user?.finder_used ?? 0
  const isUnlimited = (n: number) => n >= 999999

  const UsageMeter = ({ label, used, limit }: { label: string; used: number; limit: number }) => (
    <div>
      <p className="text-xs text-stone-400 dark:text-white/40 mb-1">{label}</p>
      {isUnlimited(limit) ? (
        <p className="text-sm font-medium text-stone-700 dark:text-white flex items-center gap-1">
          <Infinity size={14} className="text-blue-500" /> Unlimited
        </p>
      ) : (
        <>
          <p className="text-sm font-medium text-stone-700 dark:text-white">{used} / {limit}</p>
          <div className="w-28 h-1.5 bg-stone-200 dark:bg-white/10 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${Math.min((used / limit) * 100, 100)}%` }}
            />
          </div>
        </>
      )}
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">

      <div>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-white tracking-tight">Billing & Plans</h1>
        <p className="text-stone-500 dark:text-white/50 mt-1 text-sm">Manage your subscription and usage</p>
      </div>

      {/* Current plan summary */}
      <div className="rounded-xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/[0.03] p-6">
        <div className="flex items-start justify-between flex-wrap gap-6">
          <div>
            <p className="text-xs text-stone-400 dark:text-white/40 uppercase tracking-widest mb-1">Current plan</p>
            <div className="flex items-center gap-3">
              <span className="text-xl font-semibold text-stone-900 dark:text-white capitalize">
                {currentPlan === 'pro' ? 'Executive' : currentPlan}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-medium">Active</span>
            </div>
            {currentPlan !== 'free' && (
              <p className="text-stone-400 dark:text-white/40 text-sm mt-1">
                Billed {billing === 'annual' ? 'annually' : 'monthly'}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-4 sm:gap-8">
            <UsageMeter label="Reports this month" used={reportsUsed} limit={reportsLimit} />
            <UsageMeter label="Deals this month" used={dealsUsed} limit={dealsLimit} />
            <UsageMeter label="Finder searches" used={finderUsed} limit={finderLimit} />
          </div>
        </div>
      </div>

      {/* Billing toggle */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-medium text-stone-900 dark:text-white">Choose a plan</h2>
        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-white/[0.05] rounded-lg border border-stone-200 dark:border-white/10">
          <button
            onClick={() => setBilling('monthly')}
            className={`text-xs px-3 py-1.5 rounded-md transition-all font-medium ${
              billing === 'monthly'
                ? 'bg-white dark:bg-white/10 text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-400 dark:text-white/40 hover:text-stone-600 dark:hover:text-white/60'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBilling('annual')}
            className={`text-xs px-3 py-1.5 rounded-md transition-all font-medium flex items-center gap-1.5 ${
              billing === 'annual'
                ? 'bg-white dark:bg-white/10 text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-400 dark:text-white/40 hover:text-stone-600 dark:hover:text-white/60'
            }`}
          >
            Annual
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-semibold">
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const btn = getButtonState(plan.id)
          const price = billing === 'annual' ? plan.priceAnnual : plan.price
          const isCurrent = plan.id === currentPlan

          return (
            <div
              key={plan.id}
              className={`relative rounded-xl border p-6 flex flex-col transition-all ${
                plan.highlight
                  ? 'border-blue-500 bg-blue-500/[0.04] dark:bg-blue-500/[0.06]'
                  : 'border-stone-200 dark:border-white/10 bg-white dark:bg-white/[0.02]'
              } ${isCurrent ? 'ring-2 ring-blue-500/30' : ''}`}
            >
              {plan.highlight && (
                <div className="absolute -top-px left-1/2 -translate-x-1/2">
                  <div className="text-[10px] px-3 py-0.5 bg-blue-500 text-white rounded-b-md font-semibold tracking-wide uppercase">
                    Most Popular
                  </div>
                </div>
              )}

              <div className="mb-5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-stone-900 dark:text-white">{plan.name}</span>
                  {isCurrent && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-medium">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-400 dark:text-white/40 mb-3">{plan.description}</p>
                <div className="flex items-baseline gap-1">
                  {price === 0 ? (
                    <span className="text-3xl font-bold text-stone-900 dark:text-white">Free</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold text-stone-900 dark:text-white">${price}</span>
                      <span className="text-sm text-stone-400 dark:text-white/40">/mo</span>
                    </>
                  )}
                </div>
                {billing === 'annual' && price > 0 && (
                  <p className="text-xs text-stone-400 dark:text-white/40 mt-0.5">
                    ${(plan.price - plan.priceAnnual) * 12} saved per year
                  </p>
                )}
              </div>

              <ul className="space-y-2.5 mb-6 flex-1">
                {plan.features.map((f) => (
                  <li key={f.text} className="flex items-start gap-2.5">
                    {f.included ? (
                      <Check size={14} className="text-blue-500 mt-0.5 shrink-0" />
                    ) : (
                      <X size={14} className="text-stone-300 dark:text-white/20 mt-0.5 shrink-0" />
                    )}
                    <span className={`text-xs ${f.included ? 'text-stone-600 dark:text-white/70' : 'text-stone-300 dark:text-white/25 line-through'}`}>
                      {f.text}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                disabled={btn.disabled || upgrading === plan.id}
                onClick={() => handlePlanChange(plan.id)}
                className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                  isCurrent
                    ? 'bg-stone-100 dark:bg-white/5 text-stone-400 dark:text-white/30 cursor-default'
                    : plan.highlight
                    ? 'bg-blue-500 hover:bg-blue-600 text-white'
                    : 'bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/15 text-stone-700 dark:text-white'
                }`}
              >
                {upgrading === plan.id ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Processing...
                  </span>
                ) : btn.label}
              </button>
            </div>
          )
        })}
      </div>

      {/* Cancel subscription */}
      {currentPlan !== 'free' && (
        <div className="border-t border-stone-200 dark:border-white/10 pt-8">
          {!showCancelConfirm ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700 dark:text-white/70">Cancel subscription</p>
                <p className="text-xs text-stone-400 dark:text-white/30 mt-0.5">
                  You'll retain access until the end of your billing period, then revert to Free.
                </p>
              </div>
              <button
                onClick={() => setShowCancelConfirm(true)}
                className="text-xs text-stone-400 dark:text-white/30 hover:text-red-500 dark:hover:text-red-400 transition-colors underline underline-offset-2"
              >
                Cancel subscription
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/[0.05] p-5">
              <p className="text-sm font-medium text-stone-900 dark:text-white mb-1">Are you sure you want to cancel?</p>
              <p className="text-xs text-stone-500 dark:text-white/40 mb-4">
                Your plan will revert to Free at the end of the current billing period. You won't be charged again.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="text-xs px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  {cancelling ? 'Cancelling...' : 'Yes, cancel my subscription'}
                </button>
                <button
                  onClick={() => setShowCancelConfirm(false)}
                  className="text-xs px-4 py-2 bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/15 text-stone-700 dark:text-white rounded-lg font-medium transition-colors"
                >
                  Keep my plan
                </button>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  )
}
