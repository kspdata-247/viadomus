import Link from 'next/link'

export const metadata = {
  title: 'API Documentation — Viadomus',
  description: 'Viadomus API documentation for programmatic access to US real estate market intelligence.',
}

const endpoints = [
  {
    method: 'GET',
    path: '/api/v1/market',
    title: 'Market Report',
    description: 'Full market intelligence report for any US zip code. Returns price trends, rent data, vacancy, employment, walkability, crime, permits, and investment analysis.',
    params: [
      { name: 'zip', type: 'string', required: true, desc: '5-digit US zip code' },
      { name: 'ai', type: 'boolean', required: false, desc: 'Include AI narrative analysis. Default: true' },
    ],
    example: `curl -X GET "https://viadomus.io/api/v1/market?zip=78701" \\
  -H "Authorization: Bearer vd_your_api_key"`,
    response: `{
  "zip": "78701",
  "city": "Austin",
  "state": "TX",
  "zhvi_value": 725000,
  "zhvi_value_yoy_pct": 0,
  "zori_rent": 2800,
  "zori_rent_yoy_pct": 0.94,
  "gross_yield": 4.63,
  "vacancy_rate": 9.0,
  "unemployment_rate": 3.1,
  "walk_score": 99,
  "violent_crime_rate": 36.8,
  "median_rent_1bed": 2100,
  "median_rent_2bed": 2800,
  "days_on_market": 73,
  "active_listings": 191,
  "ai_sentiment": "neutral",
  "ai_headline": "...",
  "ai_verdict": "...",
  "_meta": { "calls_used": 1, "calls_limit": 500 }
}`,
    limit: '500 calls/month',
  },
  {
    method: 'POST',
    path: '/api/v1/deal',
    title: 'Deal Analyser',
    description: 'Analyse a rental property investment. Returns cashflow, cap rate, cash-on-cash return, DSCR, 5-year projection, and a BUY / HOLD / PASS verdict.',
    params: [
      { name: 'address', type: 'string', required: true, desc: 'Full property address' },
      { name: 'purchase_price', type: 'number', required: true, desc: 'Purchase price in USD' },
      { name: 'down_payment_pct', type: 'number', required: false, desc: 'Down payment %. Default: 20' },
      { name: 'interest_rate', type: 'number', required: false, desc: 'Annual interest rate %. Default: current 30yr rate' },
      { name: 'loan_term_years', type: 'number', required: false, desc: 'Loan term. Default: 30' },
      { name: 'bedrooms', type: 'number', required: false, desc: 'Number of bedrooms for rent estimate' },
    ],
    example: `curl -X POST "https://viadomus.io/api/v1/deal" \\
  -H "Authorization: Bearer vd_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "address": "123 Main St, Austin, TX 78701",
    "purchase_price": 450000,
    "down_payment_pct": 25,
    "bedrooms": 2
  }'`,
    response: `{
  "address": "123 Main St, Austin, TX 78701",
  "purchase_price": 450000,
  "monthly_cashflow": 142,
  "annual_cashflow": 1704,
  "cap_rate": 5.2,
  "cash_on_cash": 3.8,
  "dscr": 1.12,
  "gross_yield": 4.63,
  "ai_recommendation": "negotiate",
  "ai_verdict": "...",
  "_meta": { "calls_used": 1, "calls_limit": 200 }
}`,
    limit: '200 calls/month',
  },
  {
    method: 'POST',
    path: '/api/v1/search',
    title: 'Market Search',
    description: 'Search and rank US real estate markets using natural language or structured filters. Returns matching zip codes ranked by yield, rent, or value.',
    params: [
      { name: 'query', type: 'string', required: true, desc: 'Natural language search query' },
      { name: 'limit', type: 'number', required: false, desc: 'Max results to return. Default: 10, max: 50' },
    ],
    example: `curl -X POST "https://viadomus.io/api/v1/search" \\
  -H "Authorization: Bearer vd_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "query": "High yield Sun Belt markets under $200K home value",
    "limit": 10
  }'`,
    response: `{
  "markets": [
    {
      "zip": "30315",
      "city": "Atlanta",
      "state": "GA",
      "zhvi_value": 185000,
      "zori_rent": 1650,
      "gross_yield": 10.7
    }
  ],
  "total": 10,
  "ranked_by": "gross_yield",
  "_meta": { "calls_used": 1, "calls_limit": 100 }
}`,
    limit: '100 calls/month',
  },
  {
    method: 'GET',
    path: '/api/v1/national',
    title: 'National Benchmarks',
    description: 'Current US national real estate benchmarks including median home value, median rent, vacancy rate, unemployment, and mortgage rates.',
    params: [],
    example: `curl -X GET "https://viadomus.io/api/v1/national" \\
  -H "Authorization: Bearer vd_your_api_key"`,
    response: `{
  "median_home_value": 366019,
  "value_yoy": 0.4,
  "median_rent": 1910,
  "rent_yoy": 1.8,
  "vacancy_rate": 7.2,
  "unemployment_rate": 4.1,
  "avg_walk_score": 48,
  "_meta": { "note": "National benchmarks — no call limit" }
}`,
    limit: 'Unlimited',
  },
]

const methodColor = (method: string) => {
  if (method === 'GET') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
  if (method === 'POST') return 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400'
  return 'bg-stone-100 text-stone-700'
}

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-white text-stone-900">
      {/* Header */}
      <div className="border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="font-bold text-stone-900 text-lg">Viadomus</span>
            <span className="text-stone-400 text-sm">/ API Docs</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/dashboard/settings#api" className="text-sm text-blue-600 hover:underline">Get API key →</Link>
            <Link href="/dashboard/billing" className="text-sm px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">Upgrade to Executive</Link>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-12">

        {/* Intro */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-3">API Reference</h1>
          <p className="text-stone-500 text-lg max-w-2xl">Programmatic access to Viadomus real estate market intelligence. Available on the Executive plan.</p>
        </div>

        {/* Authentication */}
        <div className="mb-12 p-6 bg-stone-50 rounded-xl border border-stone-200">
          <h2 className="text-lg font-semibold mb-3">Authentication</h2>
          <p className="text-stone-600 text-sm mb-3">All API requests require an API key passed as a Bearer token in the Authorization header.</p>
          <pre className="bg-stone-900 text-stone-100 rounded-lg p-4 text-sm overflow-x-auto">
{`Authorization: Bearer vd_your_api_key`}
          </pre>
          <p className="text-stone-400 text-xs mt-3">Generate your API key in <Link href="/dashboard/settings#api" className="text-blue-600 hover:underline">Settings → API Access</Link>. Executive plan required.</p>
        </div>

        {/* Base URL */}
        <div className="mb-12 p-6 bg-stone-50 rounded-xl border border-stone-200">
          <h2 className="text-lg font-semibold mb-3">Base URL</h2>
          <pre className="bg-stone-900 text-stone-100 rounded-lg p-4 text-sm">
{`https://viadomus.io`}
          </pre>
        </div>

        {/* Rate limits */}
        <div className="mb-12">
          <h2 className="text-xl font-semibold mb-4">Rate Limits</h2>
          <div className="grid grid-cols-4 gap-4">
            {[
              { endpoint: 'Market Report', limit: '500', period: 'per month' },
              { endpoint: 'Deal Analyser', limit: '200', period: 'per month' },
              { endpoint: 'Market Search', limit: '100', period: 'per month' },
              { endpoint: 'National Data', limit: '∞', period: 'unlimited' },
            ].map(({ endpoint, limit, period }) => (
              <div key={endpoint} className="p-4 border border-stone-200 rounded-xl text-center">
                <p className="text-2xl font-bold text-stone-900">{limit}</p>
                <p className="text-xs text-stone-400 mt-0.5">{period}</p>
                <p className="text-xs font-medium text-stone-600 mt-2">{endpoint}</p>
              </div>
            ))}
          </div>
          <p className="text-stone-400 text-sm mt-3">Limits reset on the 1st of each month. Each response includes <code className="text-xs bg-stone-100 px-1 py-0.5 rounded">_meta.calls_used</code> and <code className="text-xs bg-stone-100 px-1 py-0.5 rounded">_meta.calls_limit</code> so you can track usage programmatically.</p>
        </div>

        {/* Endpoints */}
        <div className="space-y-12">
          <h2 className="text-xl font-semibold">Endpoints</h2>
          {endpoints.map((ep) => (
            <div key={ep.path} className="border border-stone-200 rounded-xl overflow-hidden">
              {/* Endpoint header */}
              <div className="p-6 border-b border-stone-200">
                <div className="flex items-center gap-3 mb-2">
                  <span className={`text-xs font-bold px-2 py-1 rounded font-mono ${methodColor(ep.method)}`}>{ep.method}</span>
                  <code className="text-sm font-mono text-stone-700">{ep.path}</code>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-500 ml-auto">{ep.limit}</span>
                </div>
                <h3 className="text-lg font-semibold text-stone-900">{ep.title}</h3>
                <p className="text-stone-500 text-sm mt-1">{ep.description}</p>
              </div>

              {/* Parameters */}
              {ep.params.length > 0 && (
                <div className="p-6 border-b border-stone-200">
                  <h4 className="text-sm font-semibold text-stone-700 mb-3">Parameters</h4>
                  <div className="space-y-2">
                    {ep.params.map((p) => (
                      <div key={p.name} className="grid grid-cols-4 gap-4 text-sm items-start">
                        <code className="font-mono text-blue-600 text-xs">{p.name}</code>
                        <span className="text-stone-400 text-xs">{p.type}{p.required ? ' · required' : ' · optional'}</span>
                        <span className="text-stone-600 text-xs col-span-2">{p.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Example */}
              <div className="p-6 border-b border-stone-200">
                <h4 className="text-sm font-semibold text-stone-700 mb-3">Example Request</h4>
                <pre className="bg-stone-900 text-stone-100 rounded-lg p-4 text-xs overflow-x-auto">{ep.example}</pre>
              </div>

              {/* Response */}
              <div className="p-6">
                <h4 className="text-sm font-semibold text-stone-700 mb-3">Example Response</h4>
                <pre className="bg-stone-50 border border-stone-200 rounded-lg p-4 text-xs overflow-x-auto text-stone-700">{ep.response}</pre>
              </div>
            </div>
          ))}
        </div>

        {/* Error codes */}
        <div className="mt-12">
          <h2 className="text-xl font-semibold mb-4">Error Codes</h2>
          <div className="border border-stone-200 rounded-xl overflow-hidden">
            {[
              { code: '400', title: 'Bad Request', desc: 'Missing or invalid parameters' },
              { code: '401', title: 'Unauthorized', desc: 'Missing, invalid, or expired API key' },
              { code: '403', title: 'Forbidden', desc: 'API access requires Executive plan' },
              { code: '429', title: 'Too Many Requests', desc: 'Monthly API limit reached. Resets on the 1st.' },
              { code: '500', title: 'Server Error', desc: 'Internal error. Contact support if persistent.' },
            ].map(({ code, title, desc }, i, arr) => (
              <div key={code} className={`grid grid-cols-4 gap-4 p-4 text-sm items-center ${i < arr.length - 1 ? 'border-b border-stone-100' : ''}`}>
                <code className="font-mono font-bold text-red-600">{code}</code>
                <span className="font-medium text-stone-700">{title}</span>
                <span className="text-stone-500 col-span-2">{desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-stone-200 flex items-center justify-between">
          <p className="text-stone-400 text-sm">Questions? <a href="mailto:support@viadomus.io" className="text-blue-600 hover:underline">support@viadomus.io</a></p>
          <Link href="/dashboard/settings#api" className="text-sm px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">Get your API key →</Link>
        </div>

      </div>
    </div>
  )
}
