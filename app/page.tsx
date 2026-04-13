import Link from 'next/link'
import { TrendingUp, BarChart2, Shield, Zap } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-stone-50">
      {/* Nav */}
      <nav className="border-b border-stone-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="font-bold text-stone-900 text-lg">Viadomus</span>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-stone-600 hover:text-stone-900">Sign in</Link>
            <Link href="/signup" className="text-sm bg-[#c2622a] text-white px-4 py-2 rounded-lg hover:bg-[#a8501f] transition-colors">
              Get started free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 bg-[#c2622a]/10 text-[#c2622a] text-xs font-medium px-3 py-1.5 rounded-full mb-6">
          <Zap className="w-3 h-3" /> AI-powered real estate intelligence
        </div>
        <h1 className="text-5xl font-bold text-stone-900 leading-tight mb-4">
          CoStar-quality analytics.<br />
          <span className="text-[#c2622a]">Not CoStar prices.</span>
        </h1>
        <p className="text-xl text-stone-500 max-w-2xl mx-auto mb-8">
          Market reports, deal analysis, and AI recommendations for any US property.
          For investors who move fast.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link href="/signup" className="bg-[#c2622a] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#a8501f] transition-colors">
            Start for free
          </Link>
          <Link href="/login" className="bg-white text-stone-700 px-6 py-3 rounded-lg font-semibold border border-stone-200 hover:bg-stone-50 transition-colors">
            Sign in
          </Link>
        </div>
        <p className="text-stone-400 text-sm mt-4">Free plan available. No credit card required.</p>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <div className="w-10 h-10 bg-[#c2622a]/10 rounded-lg flex items-center justify-center mb-4">
              <TrendingUp className="w-5 h-5 text-[#c2622a]" />
            </div>
            <h3 className="font-semibold text-stone-900 mb-2">Market Intelligence Reports</h3>
            <p className="text-stone-500 text-sm leading-relaxed">
              Enter any US zip code and get an AI-generated market analysis in seconds.
              Price trends, rental rates, vacancy, employment signals, and an investment score 0–100.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <div className="w-10 h-10 bg-[#c2622a]/10 rounded-lg flex items-center justify-center mb-4">
              <BarChart2 className="w-5 h-5 text-[#c2622a]" />
            </div>
            <h3 className="font-semibold text-stone-900 mb-2">Deal Analyser</h3>
            <p className="text-stone-500 text-sm leading-relaxed">
              Enter a property address and purchase terms. Get AVM valuation, rental estimate,
              full cashflow model, cap rate, cash-on-cash, and an AI buy/pass/negotiate recommendation.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="max-w-5xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold text-center text-stone-900 mb-8">Simple pricing</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'Free',    price: '$0',    sub: 'forever',  items: ['3 reports/mo', '1 deal/mo'] },
            { name: 'Starter', price: '$199',  sub: '/month',   items: ['30 reports/mo', '15 deals/mo'], popular: true },
            { name: 'Growth',  price: '$299',  sub: '/month',   items: ['100 reports/mo', '50 deals/mo'] },
            { name: 'Pro',     price: '$499',  sub: '/month',   items: ['Unlimited', 'API access'] },
          ].map(plan => (
            <div key={plan.name} className={`bg-white rounded-xl border p-5 ${plan.popular ? 'border-[#c2622a] ring-1 ring-[#c2622a]/20' : 'border-stone-200'}`}>
              {plan.popular && <div className="text-xs text-[#c2622a] font-medium mb-2">Most popular</div>}
              <div className="font-bold text-stone-900 mb-1">{plan.name}</div>
              <div className="text-2xl font-bold mb-0.5">{plan.price}<span className="text-sm text-stone-400 font-normal">{plan.sub}</span></div>
              <ul className="mt-3 space-y-1">
                {plan.items.map(i => <li key={i} className="text-xs text-stone-500">• {i}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 mt-12">
        <div className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between text-sm text-stone-400">
          <span>© 2026 Viadomus</span>
          <span>viadomus.io</span>
        </div>
      </footer>
    </div>
  )
}
