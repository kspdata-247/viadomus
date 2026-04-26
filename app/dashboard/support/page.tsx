'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, Mail, CheckCircle2 } from 'lucide-react'

const FAQ_SECTIONS = [
  {
    title: 'How to use Viadomus',
    items: [
      {
        q: 'What does National Overview show?',
        a: 'National Overview gives you a US-wide snapshot: average home values, rents, vacancy, unemployment, mortgage rates, building permits, and the top 20 zip codes ranked by gross yield. It\'s the starting point for spotting regional trends before drilling into specific markets.',
      },
      {
        q: 'How do I use Market Finder?',
        a: 'Market Finder lets you search for the best rental markets using plain-language queries like "high-yield markets in Texas" or "affordable mid-sized cities in the Midwest." It returns a ranked list of zip codes matching your criteria. Use it when you don\'t know which market to analyse yet.',
      },
      {
        q: 'How do Market Reports work?',
        a: 'Enter any US zip code to get a full market analysis: home values, rents by bedroom, rental and sale market activity, livability and crime scores, building permit trends, demographics, and narrative insights. This is your deep-dive tool once you\'ve identified a market worth investigating.',
      },
      {
        q: 'What is My Portfolio?',
        a: 'My Portfolio lets you save markets you\'re tracking and compare them side-by-side across key metrics: yield, home values, rent growth, vacancy, and more. The portfolio view also generates an overall insight comparing your markets to help you spot which stand out.',
      },
      {
        q: 'How does Deal Analyser work?',
        a: 'Deal Analyser takes a specific property address and runs a full underwriting model: automated valuation, estimated market rent, gross rent multiplier, cash-on-cash return, cap rate, and a 5-year projection of cashflow and appreciation. Use it to stress-test individual deals before you commit.',
      },
      {
        q: 'Can I export reports?',
        a: 'Yes. Market Reports can be exported as PDF on the Executive plan. The PDF mirrors the on-screen report with all charts and narrative insights, ready to share with lenders, partners, or yourself for offline review.',
      },
    ],
  },
  {
    title: 'API access',
    items: [
      {
        q: 'What is API access?',
        a: 'The API lets you pull Viadomus data programmatically — market reports, deal analyses, and finder searches — from your own scripts, spreadsheets, or applications. It returns the same data you see in the dashboard, in JSON, with a single authenticated request.',
        link: { href: '/docs', label: 'Read the API docs' },
      },
      {
        q: 'Who can use the API?',
        a: 'API access is included with the Executive plan. Generate your personal API key from the dashboard once you\'re on Executive and you\'re ready to go.',
      },
      {
        q: 'What are the API limits?',
        a: 'Executive plan includes 2,000 market report calls, 1,000 deal analysis calls, and 500 finder search calls per month. Each endpoint has its own counter and they reset on the first of every month.',
      },
      {
        q: 'How are API calls counted?',
        a: 'Each successful request counts once against the relevant endpoint counter. Failed requests, rate-limited responses, and errors don\'t count. You can see your current usage on the Billing page.',
      },
      {
        q: 'What happens if I hit the API limit?',
        a: 'Requests will return a 429 response until the next monthly reset. If you need higher API limits, contact support and we\'ll work something out.',
      },
    ],
  },
  {
    title: 'Account & billing',
    items: [
      {
        q: 'What plans are available?',
        a: 'There are three plans. Free gives you 1 market report and 1 deal analysis per month. Analyst ($89/mo) includes 25 reports, 15 deals, 10 finder searches, and a 5-market portfolio. Executive ($149/mo) includes 500 reports, 200 deals, 100 finder searches, a 20-market portfolio, PDF export, and API access. Annual billing saves 20%.',
        link: { href: '/dashboard/billing', label: 'View plans' },
      },
      {
        q: 'How do I cancel my subscription?',
        a: 'Go to the Billing page and click Cancel next to your current plan. Your access continues until the end of your current billing period.',
        link: { href: '/dashboard/billing', label: 'Manage subscription' },
      },
      {
        q: 'What happens when I hit my monthly limit?',
        a: 'Reports, deals, and finder searches reset on the first of each month. If you need more before then, upgrade on the Billing page — the higher limit applies immediately and carries over the usage you\'ve already spent.',
      },
      {
        q: 'How are usage limits counted?',
        a: 'A Market Report counts once per zip code per month, no matter how many times you open it. Deal Analyser counts once per property address per month. Finder searches count per submission. If a call fails or returns no result, it doesn\'t count.',
      },
      {
        q: 'Can I change plans mid-cycle?',
        a: 'Yes. Upgrades take effect immediately and you keep any usage already spent. Downgrades take effect at the end of your current billing period to avoid losing access you\'ve already paid for.',
      },
    ],
  },
  {
    title: 'Data & methodology',
    items: [
      {
        q: 'How current is the data?',
        a: 'National benchmarks like mortgage rates, home values, rents, vacancy and unemployment refresh weekly. Per-market data (your zip-level reports, listings, demographics) is refreshed automatically when cached for more than 30 days. Every report shows when its data was last updated.',
      },
      {
        q: 'What is gross yield?',
        a: 'Gross yield is annual rent divided by home value, expressed as a percentage. It\'s the simplest measure of rental return before expenses. A 7% gross yield means a $200K home rents for ~$14K/year. We use median home values and median rents by zip code to calculate it.',
      },
      {
        q: 'What does the home value index represent?',
        a: 'The home value index reflects typical middle-tier home prices for the zip code, updated monthly. It smooths out outliers from very low-end and luxury properties to give you a representative number you can compare across markets.',
      },
      {
        q: 'What does the rent index represent?',
        a: 'The rent index tracks typical asking rents for the zip code, updated monthly. It\'s weighted to reflect the overall rental mix rather than any single property type, so you can compare rent levels across markets on an apples-to-apples basis.',
      },
      {
        q: 'How is vacancy rate calculated?',
        a: 'Rental vacancy is the share of rental units currently unoccupied and available to rent. Lower is tighter. We show state-level vacancy on Market Reports because zip-level vacancy data is sparse and less reliable.',
      },
      {
        q: 'What do the livability scores measure?',
        a: 'Walk, transit, and bike scores each run 0–100 and measure how easy it is to get around without a car. Higher scores correlate with renter demand and retention. We also show a crime index normalized against the national average.',
      },
      {
        q: 'Why do building permits matter?',
        a: 'New residential permits authorized each month signal future supply coming into the market. Rising permits = more competition for landlords. Falling permits = tighter supply, stronger rent growth. We track state-level permits on a 12-month rolling window.',
      },
      {
        q: 'What does the market cycle indicator mean?',
        a: 'The market cycle compares current home values to the peak of the 2021–2022 cycle. "Value below peak" means prices have corrected and could be a better entry point. "Near peak" means prices are at or above historical highs and may carry more downside risk.',
      },
      {
        q: 'How are narrative insights generated?',
        a: 'Narrative insights are generated from the same underlying data you see on the report. They\'re meant to summarize patterns and flag notable signals, not replace your own analysis. Always verify key numbers against the metrics shown on the report.',
      },
    ],
  },
]

type Category = 'general' | 'bug' | 'billing' | 'feature'

export default function SupportPage() {
  const [openItem, setOpenItem] = useState<string | null>(null)
  const [form, setForm] = useState<{ category: Category; subject: string; message: string }>({
    category: 'general',
    subject: '',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    if (!form.subject.trim() || !form.message.trim()) {
      setError('Subject and message are required')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (res.ok) {
        setSubmitted(true)
        setForm({ category: 'general', subject: '', message: '' })
      } else {
        setError(data.error || 'Failed to submit. Please try again.')
      }
    } catch {
      setError('Failed to submit. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-8 sm:space-y-10">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">Help & Support</h1>
        <p className="text-sm sm:text-base text-stone-500 dark:text-[#6b7280] mt-1">Find answers to common questions or get in touch directly.</p>
      </div>

      <div className="space-y-8 sm:space-y-10">
        {FAQ_SECTIONS.map((section) => (
          <div key={section.title}>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-3">{section.title}</h2>
            <div className="bg-white dark:bg-[#0d1117] rounded-xl border border-stone-200 dark:border-[#1f2937] divide-y divide-stone-100 dark:divide-[#1f2937]">
              {section.items.map((item) => {
                const id = `${section.title}-${item.q}`
                const open = openItem === id
                return (
                  <div key={id}>
                    <button
                      onClick={() => setOpenItem(open ? null : id)}
                      className="w-full flex items-start justify-between gap-3 p-4 sm:p-5 text-left hover:bg-stone-50 dark:hover:bg-[#1a2030] transition-colors"
                    >
                      <span className="text-sm sm:text-base font-medium text-stone-900 dark:text-white">{item.q}</span>
                      <ChevronDown className={`w-4 h-4 text-stone-400 shrink-0 mt-0.5 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <div className="px-4 pb-4 sm:px-5 sm:pb-5 -mt-1">
                        <p className="text-sm text-stone-600 dark:text-[#9ca3af] leading-relaxed">{item.a}</p>
                        {(item as any).link && (
                          <Link href={(item as any).link.href} className="inline-block mt-3 text-sm text-[#3b82f6] hover:underline">
                            {(item as any).link.label} →
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-3">Still need help?</h2>
        <div className="bg-white dark:bg-[#0d1117] rounded-xl border border-stone-200 dark:border-[#1f2937] p-4 sm:p-6">
          {submitted ? (
            <div className="text-center py-6">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
              <p className="font-semibold text-stone-900 dark:text-white mb-1">Message sent</p>
              <p className="text-sm text-stone-500 dark:text-[#6b7280]">We&apos;ll get back to you within 1 business day.</p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-4 text-sm text-[#3b82f6] hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-2 text-stone-500 dark:text-[#6b7280]">
                <Mail className="w-4 h-4 mt-0.5 shrink-0" />
                <p className="text-sm">Send us a message and we&apos;ll reply by email usually within 1 business day.</p>
              </div>
              <div>
                <label className="text-sm font-medium text-stone-700 dark:text-[#9ca3af] block mb-1.5">What&apos;s this about?</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['general', 'bug', 'billing', 'feature'] as Category[]).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setForm({ ...form, category: cat })}
                      className={`px-3 py-2 rounded-lg border text-sm font-medium capitalize transition-colors ${
                        form.category === cat
                          ? 'bg-[#3b82f6]/10 border-[#3b82f6] text-[#3b82f6]'
                          : 'bg-white dark:bg-[#0d1117] border-stone-200 dark:border-[#1f2937] text-stone-600 dark:text-[#9ca3af] hover:bg-stone-50 dark:hover:bg-[#1a2030]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-stone-700 dark:text-[#9ca3af] block mb-1.5">Subject</label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="Brief summary"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-200 dark:border-[#1f2937] bg-white dark:bg-[#0d1117] text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6] text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-stone-700 dark:text-[#9ca3af] block mb-1.5">Message</label>
                <textarea
                  rows={6}
                  maxLength={10000}
                  placeholder="Tell us what's happening, what you expected, and any steps to reproduce if it's a bug."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-200 dark:border-[#1f2937] bg-white dark:bg-[#0d1117] text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6] text-sm resize-none"
                />
                <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">{form.message.length} / 10,000</p>
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full sm:w-auto bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 text-white px-5 py-2.5 rounded-lg font-medium text-sm transition-colors"
              >
                {submitting ? 'Sending...' : 'Send message'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
