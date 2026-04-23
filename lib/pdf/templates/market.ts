import type { ZipMarketSnapshot } from '@/types'

/* ============ Helpers (copied verbatim from app/dashboard/market/page.tsx) ============ */

function getMarketCycle(zhviYoy?: number, zoriYoy?: number, vacancyRate?: number, permitsLatest?: number, permitsTrend?: number[]) {
  let bullPoints = 0, bearPoints = 0
  if (zhviYoy !== undefined) zhviYoy > 2 ? bullPoints++ : zhviYoy < 0 ? bearPoints += 2 : bearPoints++
  if (zoriYoy !== undefined) zoriYoy > 2 ? bullPoints++ : zoriYoy < 0 ? bearPoints += 2 : bearPoints++
  if (vacancyRate !== undefined) vacancyRate < 6 ? bullPoints += 2 : vacancyRate > 10 ? bearPoints += 2 : bearPoints++
  if (permitsTrend && permitsTrend.length >= 6) {
    const recent = permitsTrend.slice(-3).reduce((a, b) => a + b, 0) / 3
    const older = permitsTrend.slice(0, 3).reduce((a, b) => a + b, 0) / 3
    recent > older * 1.1 ? bullPoints++ : recent < older * 0.9 ? bearPoints++ : null
  }
  if (bullPoints >= 4) return { cycle: 'Expansion', color: '#047857', description: 'Strong demand, rising values and rents' }
  if (bullPoints >= 2 && bearPoints <= 1) return { cycle: 'Recovery', color: '#2563eb', description: 'Market stabilising after correction' }
  if (bearPoints >= 4) return { cycle: 'Contraction', color: '#b91c1c', description: 'Declining values and softening rents' }
  return { cycle: 'Plateau', color: '#a16207', description: 'Mixed signals, sideways movement' }
}

function getPeakTrough(spark?: number[], labels?: string[]) {
  if (!spark || !labels || spark.length < 2) return null
  const peak = Math.max(...spark)
  const trough = Math.min(...spark)
  const peakIdx = spark.indexOf(peak)
  const troughIdx = spark.indexOf(trough)
  const current = spark[spark.length - 1]
  return {
    peak, peakDate: labels[peakIdx] || '',
    trough, troughDate: labels[troughIdx] || '',
    pctFromPeak: parseFloat(((current - peak) / peak * 100).toFixed(1)) || 0,
  }
}

function getSupplyPressure(permitsLatest?: number, population?: number) {
  if (!permitsLatest || !population) return null
  const annualPer1000 = (permitsLatest * 12 / population) * 1000
  if (annualPer1000 > 20) return { level: 'High', color: '#b91c1c', ratio: parseFloat(annualPer1000.toFixed(1)) }
  if (annualPer1000 > 10) return { level: 'Moderate', color: '#a16207', ratio: parseFloat(annualPer1000.toFixed(1)) }
  return { level: 'Low', color: '#047857', ratio: parseFloat(annualPer1000.toFixed(1)) }
}

function getRiskFactors(data: ZipMarketSnapshot): string[] {
  const risks: string[] = []
  if ((data.vacancy_rate || 0) > 10) risks.push('Vacancy rate of ' + data.vacancy_rate + '% is ' + (Math.round((data.vacancy_rate || 0) / 7 * 10) / 10).toFixed(1) + 'x the healthy 5-7% threshold — signals oversupply')
  if ((data.zori_rent_yoy_pct || 0) < 0) risks.push('Rents declining ' + Math.abs(data.zori_rent_yoy_pct || 0) + '% YoY — reduces income potential for new acquisitions')
  if ((data.zhvi_value_yoy_pct || 0) < 0) risks.push('Home values down ' + Math.abs(data.zhvi_value_yoy_pct || 0) + '% YoY — negative equity risk for leveraged purchases')
  if ((data.mortgage_rate || 0) > 7) risks.push('30yr mortgage at ' + data.mortgage_rate + '% compresses cashflow — requires larger down payment for positive returns')
  if ((data.unemployment_rate || 0) > 5) risks.push('Unemployment at ' + data.unemployment_rate + '% above healthy 4% — tenant default risk elevated')
  if ((data.violent_crime_rate || 0) > 35) risks.push('Violent crime rate above state average — may impact tenant quality and insurance costs')
  if ((data.gross_yield || 0) < 4) risks.push('Gross yield of ' + data.gross_yield + '% is below the 5%+ threshold for positive cashflow at current rates')
  if (risks.length === 0) risks.push('No major risk factors identified — market fundamentals appear stable')
  return risks
}

/* ============ Formatters ============ */

const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)
  )

const fmtCurrency = (n?: number) => n == null ? '—' : '$' + Math.round(n).toLocaleString('en-US')
const fmtPct = (n?: number, digits = 1) => n == null ? '—' : `${n >= 0 ? '+' : ''}${n.toFixed(digits)}%`
const fmtNum = (n?: number) => n == null ? '—' : Math.round(n).toLocaleString('en-US')

/* ============ SVG primitives ============ */

function sparkline(values?: number[], color = '#3b82f6', w = 520, h = 110): string {
  if (!values || values.length < 2) return ''
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const step = w / (values.length - 1)
  const pts = values.map((v, i) => `${i * step},${h - ((v - min) / range) * (h - 10) - 5}`).join(' ')
  const areaPts = `0,${h} ${pts} ${w},${h}`
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style="width:100%;height:${h}px;display:block">
    <polygon points="${areaPts}" fill="${color}" opacity="0.08"/>
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2"/>
  </svg>`
}

function donut(renterPct: number, w = 110): string {
  const cx = w / 2, cy = w / 2, r = w / 2 - 6
  const circ = 2 * Math.PI * r
  const renterLen = (renterPct / 100) * circ
  return `<svg viewBox="0 0 ${w} ${w}" xmlns="http://www.w3.org/2000/svg" style="width:${w}px;height:${w}px">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e5e7eb" stroke-width="12"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#3b82f6" stroke-width="12"
            stroke-dasharray="${renterLen} ${circ - renterLen}" stroke-dashoffset="${circ / 4}"
            transform="rotate(-90 ${cx} ${cy})"/>
  </svg>`
}

function gauge(pct: number, w = 160): string {
  const h = w / 2 + 10
  const cx = w / 2, cy = w / 2
  const r = w / 2 - 10
  const clamped = Math.max(0, Math.min(50, pct))
  const angle = (clamped / 50) * Math.PI
  const nx = cx - r * Math.cos(angle)
  const ny = cy - r * Math.sin(angle)
  const color = pct < 30 ? '#047857' : pct < 40 ? '#a16207' : '#b91c1c'
  const label = pct < 30 ? 'Affordable' : pct < 40 ? 'Moderate' : 'Cost-burdened'
  const startX = cx - r, startY = cy
  const endX = cx + r, endY = cy
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:${w}px;height:${h}px">
    <path d="M ${startX} ${startY} A ${r} ${r} 0 0 1 ${endX} ${endY}" fill="none" stroke="#e5e7eb" stroke-width="10" stroke-linecap="round"/>
    <path d="M ${startX} ${startY} A ${r} ${r} 0 0 1 ${nx} ${ny}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"/>
    <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="#1c1917" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="3" fill="#1c1917"/>
    <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="16" font-weight="700" fill="${color}">${pct.toFixed(1)}%</text>
    <text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="8" fill="#78716c">${label}</text>
  </svg>`
}

function scoreBar(score: number, color: string): string {
  const pct = Math.max(0, Math.min(100, score))
  return `<div style="flex:1;height:8px;background:#e7e5e4;border-radius:999px;overflow:hidden">
    <div style="width:${pct}%;height:100%;background:${color};border-radius:999px"></div>
  </div>`
}

function sentimentBg(s?: string): string {
  if (s === 'bullish') return 'background:#ecfdf5;color:#047857'
  if (s === 'bearish') return 'background:#fef2f2;color:#b91c1c'
  return 'background:#f1f5f9;color:#475569'
}

function scoreBg(score: number): string {
  if (score >= 75) return 'background:#ecfdf5;color:#047857'
  if (score >= 50) return 'background:#fefce8;color:#a16207'
  return 'background:#fef2f2;color:#b91c1c'
}

function signalStatus(v: number | undefined, good: number, bad: number, inverse = false) {
  if (v == null) return { color: '#9ca3af', dot: '#d1d5db' }
  const healthy = inverse ? v < good : v > good
  const warning = inverse ? v < bad : v > bad
  if (healthy) return { color: '#047857', dot: '#10b981' }
  if (warning) return { color: '#a16207', dot: '#f59e0b' }
  return { color: '#b91c1c', dot: '#ef4444' }
}

function crimeClass(v?: number, thresholds: [number, number] = [25, 40]) {
  if (v == null) return { label: '—', color: '#78716c' }
  if (v < thresholds[0]) return { label: 'Below average', color: '#047857' }
  if (v < thresholds[1]) return { label: 'Average', color: '#a16207' }
  return { label: 'Above average', color: '#b91c1c' }
}

/* ============ Template ============ */

export function renderMarketHtml(data: ZipMarketSnapshot, generatedAt: string): string {
  const location = data.city ? `${data.city}, ${data.state}` : `Zip ${data.zip}`
  const title = `${location} — Market Report`

  const cycle = getMarketCycle(data.zhvi_value_yoy_pct, data.zori_rent_yoy_pct, data.vacancy_rate, data.permits_latest, data.permits_trend)
  const valuePeak = getPeakTrough(data.zhvi_spark, data.zhvi_labels)
  const supply = getSupplyPressure(data.permits_latest, data.population)
  const risks = getRiskFactors(data)

  const execSummary = `
    <div class="grid-3 keep-together">
      <div class="mini-card">
        <div class="mini-label">Market Cycle</div>
        <div class="mini-value" style="color:${cycle.color}">${esc(cycle.cycle)}</div>
        <div class="mini-sub">${esc(cycle.description)}</div>
      </div>
      ${valuePeak ? `<div class="mini-card">
        <div class="mini-label">Value vs Peak</div>
        <div class="mini-value" style="color:${valuePeak.pctFromPeak < 0 ? '#b91c1c' : '#047857'}">${valuePeak.pctFromPeak > 0 ? '+' : ''}${valuePeak.pctFromPeak}%</div>
        <div class="mini-sub">Peak ${esc(fmtCurrency(valuePeak.peak))} · ${esc(valuePeak.peakDate)}</div>
      </div>` : ''}
      ${supply ? `<div class="mini-card">
        <div class="mini-label">Supply Pressure</div>
        <div class="mini-value" style="color:${supply.color}">${esc(supply.level)}</div>
        <div class="mini-sub">${supply.ratio} new units per 1,000 residents/yr</div>
      </div>` : ''}
    </div>
  `

  const kpis: Array<{ label: string; value: string; sub?: string }> = []
  if (data.zhvi_value != null) kpis.push({ label: 'Home Value', value: fmtCurrency(data.zhvi_value), sub: data.zhvi_value_yoy_pct != null ? `${fmtPct(data.zhvi_value_yoy_pct)} YoY` : undefined })
  if (data.zori_rent != null) kpis.push({ label: 'Median Rent', value: fmtCurrency(data.zori_rent) + '/mo', sub: data.zori_rent_yoy_pct != null ? `${fmtPct(data.zori_rent_yoy_pct)} YoY` : undefined })
  if (data.gross_yield != null) kpis.push({ label: 'Gross Yield', value: `${data.gross_yield}%`, sub: 'vs 5.1% national' })
  if (data.median_sale_price != null) kpis.push({ label: 'Median Sale Price', value: fmtCurrency(data.median_sale_price), sub: data.median_sale_price_yoy != null ? `${fmtPct(data.median_sale_price_yoy)} YoY` : undefined })
  if (data.months_supply != null) kpis.push({ label: 'Months of Supply', value: data.months_supply.toFixed(1) })
  if (data.mortgage_rate != null) kpis.push({ label: '30yr Mortgage', value: `${data.mortgage_rate}%` })
  const kpiGrid = kpis.map(k => `<div class="kpi">
    <div class="kpi-label">${esc(k.label)}</div>
    <div class="kpi-value">${esc(k.value)}</div>
    ${k.sub ? `<div class="kpi-sub">${esc(k.sub)}</div>` : ''}
  </div>`).join('')

  const rentByBed: Array<[string, number | undefined]> = [
    ['Studio', data.median_rent_studio],
    ['1 Bedroom', data.median_rent_1bed],
    ['2 Bedroom', data.median_rent_2bed],
    ['3 Bedroom', data.median_rent_3bed],
  ]
  const rentByBedHtml = rentByBed.filter(([, v]) => v != null).map(([l, v]) => `
    <div class="mini-card">
      <div class="mini-label">${esc(l)}</div>
      <div class="mini-value">${esc(fmtCurrency(v))}</div>
      <div class="mini-sub">/month</div>
    </div>
  `).join('')

  const signals: Array<{ label: string; value: string; sub: string; status: { color: string; dot: string } }> = []
  if (data.vacancy_rate != null) signals.push({ label: 'Vacancy Rate', value: `${data.vacancy_rate}%`, sub: 'healthy < 6%', status: signalStatus(data.vacancy_rate, 10, 14, true) })
  if (data.zori_rent_yoy_pct != null) signals.push({ label: 'Rent Trend', value: fmtPct(data.zori_rent_yoy_pct), sub: 'year over year', status: signalStatus(data.zori_rent_yoy_pct, 2, 0) })
  if (data.zhvi_value_yoy_pct != null) signals.push({ label: 'Value Trend', value: fmtPct(data.zhvi_value_yoy_pct, 2), sub: 'year over year', status: signalStatus(data.zhvi_value_yoy_pct, 2, 0) })
  if (data.gross_yield != null) signals.push({ label: 'Gross Yield', value: `${data.gross_yield}%`, sub: 'annual rent / value', status: signalStatus(data.gross_yield, 5, 4) })
  if (data.unemployment_rate != null) signals.push({ label: 'Unemployment', value: `${data.unemployment_rate}%`, sub: esc(data.unemployment_month || ''), status: signalStatus(data.unemployment_rate, 5, 7, true) })
  if (data.renter_pct != null) signals.push({ label: 'Renter Market', value: `${data.renter_pct.toFixed(1)}%`, sub: 'renter occupied', status: signalStatus(data.renter_pct, 40, 20) })
  const signalsHtml = signals.map(s => `
    <div class="signal-cell">
      <div class="signal-head">
        <span class="signal-dot" style="background:${s.status.dot}"></span>
        <span class="signal-label">${esc(s.label)}</span>
      </div>
      <div class="signal-value">${esc(s.value)}</div>
      <div class="signal-sub">${esc(s.sub)}</div>
    </div>
  `).join('')

  const livabilityBars: Array<{ label: string; score: number; description?: string; color: string }> = []
  if (data.walk_score != null) livabilityBars.push({ label: 'Walk Score', score: data.walk_score, description: data.walk_description, color: '#10b981' })
  if (data.transit_score != null) livabilityBars.push({ label: 'Transit', score: data.transit_score, description: data.transit_description, color: '#f59e0b' })
  if (data.bike_score != null) livabilityBars.push({ label: 'Bike Score', score: data.bike_score, description: data.bike_description, color: '#10b981' })
  const livabilityHtml = livabilityBars.map(b => `
    <div class="bar-row">
      <div class="bar-label">${esc(b.label)}</div>
      ${scoreBar(b.score, b.color)}
      <div class="bar-score">${b.score}</div>
      <div class="bar-desc">${esc(b.description || '')}</div>
    </div>
  `).join('')

  const violent = crimeClass(data.violent_crime_rate, [25, 40])
  const property = crimeClass(data.property_crime_rate, [150, 250])
  const crimeHtml = (data.violent_crime_rate != null || data.property_crime_rate != null) ? `
    <div class="grid-2 keep-together">
      ${data.violent_crime_rate != null ? `<div class="mini-card">
        <div class="mini-label">Violent Crime Rate</div>
        <div class="mini-value">${data.violent_crime_rate.toFixed(1)}</div>
        <div class="mini-sub">per 100,000 residents/month</div>
        <div style="margin-top:6px;font-size:9pt;font-weight:600;color:${violent.color}">${esc(violent.label)}</div>
      </div>` : ''}
      ${data.property_crime_rate != null ? `<div class="mini-card">
        <div class="mini-label">Property Crime Rate</div>
        <div class="mini-value">${data.property_crime_rate.toFixed(1)}</div>
        <div class="mini-sub">per 100,000 residents/month</div>
        <div style="margin-top:6px;font-size:9pt;font-weight:600;color:${property.color}">${esc(property.label)}</div>
      </div>` : ''}
    </div>
  ` : ''

  const ownerPct = data.renter_pct != null ? 100 - data.renter_pct : null
  const rentToIncome = (data.zori_rent != null && data.median_household_income != null)
    ? (data.zori_rent * 12) / data.median_household_income * 100
    : null
  const splitAffordHtml = (data.renter_pct != null || rentToIncome != null) ? `
    <div class="grid-2 keep-together">
      ${data.renter_pct != null ? `<div class="mini-card" style="display:flex;align-items:center;gap:16px">
        ${donut(data.renter_pct)}
        <div>
          <div class="mini-label" style="margin-bottom:8px">Renter vs Owner Split</div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
            <span style="width:8px;height:8px;background:#3b82f6;border-radius:999px;display:inline-block"></span>
            <span style="font-size:10pt">Renters <strong>${data.renter_pct.toFixed(0)}%</strong></span>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span style="width:8px;height:8px;background:#e5e7eb;border-radius:999px;display:inline-block"></span>
            <span style="font-size:10pt">Owners <strong>${(ownerPct ?? 0).toFixed(0)}%</strong></span>
          </div>
        </div>
      </div>` : ''}
      ${rentToIncome != null ? `<div class="mini-card" style="display:flex;align-items:center;gap:16px;justify-content:center">
        ${gauge(rentToIncome)}
        <div>
          <div class="mini-label" style="margin-bottom:4px">Rent Affordability</div>
          <div class="mini-sub">annual rent / median income</div>
        </div>
      </div>` : ''}
    </div>
  ` : ''

  const activityCards: string[] = []
  if (data.days_on_market != null) activityCards.push(`<div class="mini-card">
    <div class="mini-label">Days on Market</div>
    <div class="mini-value">${Math.round(data.days_on_market)}<span style="font-size:10pt;font-weight:400;color:#78716c"> days</span></div>
    <div class="mini-sub">Avg. sale DOM${data.rent_dom ? ` · ${Math.round(data.rent_dom)} days avg. rental` : ''}</div>
  </div>`)
  if (data.active_listings != null) activityCards.push(`<div class="mini-card">
    <div class="mini-label">Active Listings</div>
    <div class="mini-value">${data.active_listings}<span style="font-size:10pt;font-weight:400;color:#78716c"> for sale</span></div>
    <div class="mini-sub">${data.new_listings ? `${data.new_listings} new this month` : 'Current inventory'}${data.active_rentals ? ` · ${data.active_rentals} rentals` : ''}</div>
  </div>`)
  if (data.price_per_sqft != null) activityCards.push(`<div class="mini-card">
    <div class="mini-label">Price per Sq Ft</div>
    <div class="mini-value">$${Math.round(data.price_per_sqft)}<span style="font-size:10pt;font-weight:400;color:#78716c"> /sqft</span></div>
    <div class="mini-sub">Avg. sale price/sqft${data.rent_per_sqft ? ` · $${data.rent_per_sqft.toFixed(2)} rent/sqft` : ''}</div>
  </div>`)
  const activityHtml = activityCards.length ? `<div class="grid-3 keep-together">${activityCards.join('')}</div>` : ''

  const propTypeTable = (rows?: Array<{ type: string; median: number; avg: number; dom: number; listings: number }>, priceLabel = 'Median Rent') => {
    if (!rows || !rows.length) return ''
    return `<table class="proptype-table">
      <thead><tr><th>Type</th><th style="text-align:right">${priceLabel}</th><th style="text-align:right">Avg DOM</th><th style="text-align:right">Listings</th></tr></thead>
      <tbody>
        ${rows.map(r => `<tr>
          <td>${esc(r.type)}</td>
          <td class="num">${esc(fmtCurrency(r.median))}</td>
          <td class="num">${Math.round(r.dom)}d</td>
          <td class="num">${r.listings}</td>
        </tr>`).join('')}
      </tbody>
    </table>`
  }

  const permitsHtml = (data.permits_trend && data.permits_trend.length > 1 && data.permits_latest) ? `
    <div class="chart-block keep-together">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px">
        <div>
          <div class="chart-title">Building Permits · ${esc(data.permits_metro || data.state + ' (state)')}</div>
          <div style="font-size:14pt;font-weight:700;color:#0a0f1e">${fmtNum(data.permits_latest)}<span style="font-size:9pt;font-weight:400;color:#78716c"> units/month · ${esc(data.permits_date || '')}</span></div>
        </div>
      </div>
      ${sparkline(data.permits_trend, '#3b82f6')}
      <div style="font-size:8.5pt;color:#78716c;margin-top:4px">12-month permit trend · new residential units authorized</div>
    </div>
  ` : ''

  const aiSignalsHtml = (data.ai_key_signals || []).map(s => `<li>${esc(s)}</li>`).join('')

  const demographicsRows = [
    ['Population', fmtNum(data.population)],
    ['Median age', data.median_age != null ? String(data.median_age) : '—'],
    ['Median household income', fmtCurrency(data.median_household_income)],
    ['Unemployment', data.unemployment_rate != null ? `${data.unemployment_rate}%` : '—'],
    ['Renter share', data.renter_pct != null ? `${data.renter_pct}%` : '—'],
    ['Vacancy rate', data.vacancy_rate != null ? `${data.vacancy_rate}%` : '—'],
  ].map(([l, v]) => `<tr><td>${esc(l)}</td><td class="num">${esc(v)}</td></tr>`).join('')

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<title>${esc(title)}</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
    color: #1c1917;
    font-size: 10pt;
    line-height: 1.45;
    margin: 0;
    padding: 0;
    background: white;
  }
  .page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 2px solid #0a0f1e;
    padding-bottom: 12px;
    margin-bottom: 18px;
  }
  .logo-wrap { display: flex; align-items: center; gap: 10px; }
  .brand { font-weight: 700; font-size: 14pt; color: #0a0f1e; letter-spacing: -0.01em; }
  .brand-sub { font-size: 9pt; color: #78716c; margin-top: 1px; }
  .report-meta { text-align: right; font-size: 9pt; color: #78716c; }
  h1 { font-size: 20pt; margin: 0 0 2px 0; color: #0a0f1e; letter-spacing: -0.02em; }
  h2 {
    font-size: 11.5pt;
    margin: 20px 0 10px 0;
    color: #0a0f1e;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    border-bottom: 1px solid #e7e5e4;
    padding-bottom: 6px;
    /* Keep headers with the content they introduce — kills the orphaned-title
       page-break issue where 'TRENDS' sits alone on page 1 and charts flow to page 2. */
    page-break-after: avoid;
    break-after: avoid;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .title-row { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 8px; }
  .zip-badge { color: #78716c; font-weight: 400; font-size: 14pt; margin-left: 8px; }
  .sentiment { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 9pt; font-weight: 600; margin-left: 8px; vertical-align: middle; }
  .score { text-align: center; padding: 12px 18px; border-radius: 10px; min-width: 90px; }
  .score-num { font-size: 24pt; font-weight: 700; line-height: 1; }
  .score-max { font-size: 8pt; opacity: 0.7; margin-top: 2px; }
  .score-label { font-size: 8pt; opacity: 0.6; }
  .headline { color: #44403c; margin: 8px 0 4px 0; font-size: 10.5pt; max-width: 70%; }
  .meta-line { color: #78716c; font-size: 9pt; margin-top: 6px; }
  .meta-line strong { color: #1c1917; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .grid-6 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  /* Any block tagged keep-together shouldn't be split across a page boundary. */
  .keep-together {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .mini-card { border: 1px solid #e7e5e4; border-radius: 8px; padding: 12px 14px; background: #fafaf9;
    page-break-inside: avoid; break-inside: avoid; }
  .mini-label { font-size: 8.5pt; color: #78716c; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
  .mini-value { font-size: 15pt; font-weight: 700; color: #0a0f1e; letter-spacing: -0.01em; }
  .mini-sub { font-size: 9pt; color: #78716c; margin-top: 2px; }
  .kpi { border: 1px solid #e7e5e4; border-radius: 8px; padding: 12px 14px; background: #fafaf9;
    page-break-inside: avoid; break-inside: avoid; }
  .kpi-label { font-size: 8.5pt; color: #78716c; text-transform: uppercase; letter-spacing: 0.05em; }
  .kpi-value { font-size: 16pt; font-weight: 700; color: #0a0f1e; margin-top: 4px; letter-spacing: -0.01em; }
  .kpi-sub { font-size: 9pt; color: #57534e; margin-top: 2px; }
  .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .chart-block { border: 1px solid #e7e5e4; border-radius: 8px; padding: 14px; margin-bottom: 10px;
    page-break-inside: avoid; break-inside: avoid; }
  .chart-title { font-size: 9.5pt; color: #78716c; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; }
  .chart-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
    page-break-inside: avoid; break-inside: avoid; }
  .verdict { background: #f8fafc; border-left: 3px solid #3b82f6; padding: 14px 18px; border-radius: 4px; margin-bottom: 12px;
    page-break-inside: avoid; break-inside: avoid; }
  .verdict-label { font-size: 9pt; color: #3b82f6; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; margin-bottom: 6px; }
  .verdict-body { color: #0a0f1e; font-size: 11pt; line-height: 1.5; }
  .narrative { color: #292524; font-size: 10pt; line-height: 1.6; margin-bottom: 10px;
    page-break-inside: avoid; break-inside: avoid; }
  .narrative p { margin: 0 0 8px 0; }
  .risk-list { counter-reset: r; list-style: none; padding: 0; margin: 0; }
  .risk-list li { counter-increment: r; position: relative; padding: 8px 0 8px 28px; border-bottom: 1px solid #f5f5f4; color: #292524;
    page-break-inside: avoid; break-inside: avoid; }
  .risk-list li:last-child { border-bottom: 0; }
  .risk-list li::before { content: counter(r) "."; position: absolute; left: 0; top: 8px; color: #b91c1c; font-weight: 700; }
  .signal-cell { padding: 10px 12px; border: 1px solid #e7e5e4; border-radius: 8px; background: #fafaf9;
    page-break-inside: avoid; break-inside: avoid; }
  .signal-head { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
  .signal-dot { width: 8px; height: 8px; border-radius: 999px; display: inline-block; }
  .signal-label { font-size: 9pt; color: #57534e; font-weight: 500; }
  .signal-value { font-size: 14pt; font-weight: 700; color: #0a0f1e; letter-spacing: -0.01em; }
  .signal-sub { font-size: 8.5pt; color: #78716c; margin-top: 2px; }
  .bar-row { display: grid; grid-template-columns: 90px 1fr 30px 100px; gap: 10px; align-items: center; padding: 8px 0; border-bottom: 1px solid #f5f5f4;
    page-break-inside: avoid; break-inside: avoid; }
  .bar-row:last-child { border-bottom: 0; }
  .bar-label { font-size: 9.5pt; color: #44403c; }
  .bar-score { font-size: 10pt; font-weight: 700; color: #0a0f1e; text-align: right; font-variant-numeric: tabular-nums; }
  .bar-desc { font-size: 9pt; color: #78716c; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 7px 10px; border-bottom: 1px solid #f5f5f4; text-align: left; font-size: 10pt; }
  th { color: #78716c; font-weight: 500; text-transform: uppercase; font-size: 8.5pt; letter-spacing: 0.05em; }
  td.num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 500; }
  td.muted { color: #78716c; font-size: 9.5pt; }
  .proptype-table { border: 1px solid #e7e5e4; border-radius: 8px; overflow: hidden;
    page-break-inside: avoid; break-inside: avoid; }
  ul { margin: 6px 0 12px 0; padding-left: 20px; }
  ul li { margin-bottom: 4px; color: #292524; }
  .disclaimer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e7e5e4; color: #a8a29e; font-size: 8.5pt; line-height: 1.5; }
  .section-break { page-break-before: auto; }
</style>
</head>
<body>
  <div class="page-header">
    <div class="logo-wrap">
      <svg width="36" height="36" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="32" height="32" rx="8" fill="#1e3a5f"/>
        <path d="M6 8 L16 24 L26 8 L26 28 L6 28 Z" fill="#3b82f6" fill-opacity="0.25"/>
        <path d="M6 8 L16 24 L26 8" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="6" cy="8" r="2" fill="#60a5fa" fill-opacity="0.7"/>
        <circle cx="16" cy="24" r="2" fill="#60a5fa"/>
        <circle cx="26" cy="8" r="2.5" fill="white"/>
      </svg>
      <div>
        <div class="brand">Viadomus</div>
        <div class="brand-sub">Market Report</div>
      </div>
    </div>
    <div class="report-meta">
      Generated ${esc(generatedAt)}<br/>
      viadomus.io
    </div>
  </div>

  <div class="title-row">
    <div style="flex:1">
      <h1>
        ${esc(location)}<span class="zip-badge">${esc(data.zip)}</span>
        ${data.ai_sentiment ? `<span class="sentiment" style="${sentimentBg(data.ai_sentiment)}">${esc(data.ai_sentiment.charAt(0).toUpperCase() + data.ai_sentiment.slice(1))}</span>` : ''}
      </h1>
      ${data.county && data.state ? `<div class="meta-line">${esc(data.county)} County · ${esc(data.state)}</div>` : ''}
      ${data.ai_headline ? `<div class="headline">${esc(data.ai_headline)}</div>` : ''}
      <div class="meta-line">
        ${data.population != null ? `Pop. <strong>${fmtNum(data.population)}</strong> · Median age ${esc(data.median_age)}` : ''}
        ${data.unemployment_rate != null ? ` · Unemployment <strong>${data.unemployment_rate}%</strong>` : ''}
        ${data.mortgage_rate != null ? ` · 30yr fixed <strong>${data.mortgage_rate}%</strong>` : ''}
        ${data.median_household_income != null ? ` · Median income <strong>${fmtCurrency(data.median_household_income)}</strong>` : ''}
      </div>
    </div>
    ${data.investment_score != null ? `<div class="score" style="${scoreBg(data.investment_score)}">
      <div class="score-num">${data.investment_score}</div>
      <div class="score-max">/ 100</div>
      <div class="score-label">Score</div>
    </div>` : ''}
  </div>

  ${execSummary}

  ${data.ai_verdict ? `<h2>Executive Verdict</h2>
    <div class="verdict">
      <div class="verdict-body">${esc(data.ai_verdict)}</div>
    </div>` : ''}

  <h2>Risk Factors</h2>
  <ul class="risk-list">${risks.map(r => `<li>${esc(r)}</li>`).join('')}</ul>

  <h2>Key Indicators</h2>
  <div class="kpi-grid">${kpiGrid}</div>

  ${(data.zhvi_spark && data.zhvi_spark.length > 1) || (data.zori_spark && data.zori_spark.length > 1) ? `
    <h2>Trends</h2>
    <div class="chart-grid">
      ${data.zhvi_spark && data.zhvi_spark.length > 1 ? `<div class="chart-block">
        <div class="chart-title">Home Values · ${fmtCurrency(data.zhvi_value)}${data.zhvi_value_yoy_pct != null ? ` · ${fmtPct(data.zhvi_value_yoy_pct)}` : ''}</div>
        ${sparkline(data.zhvi_spark, (data.zhvi_value_yoy_pct ?? 0) >= 0 ? '#10b981' : '#ef4444')}
      </div>` : ''}
      ${data.zori_spark && data.zori_spark.length > 1 ? `<div class="chart-block">
        <div class="chart-title">Rent · ${fmtCurrency(data.zori_rent)}/mo${data.zori_rent_yoy_pct != null ? ` · ${fmtPct(data.zori_rent_yoy_pct)}` : ''}</div>
        ${sparkline(data.zori_spark, (data.zori_rent_yoy_pct ?? 0) >= 0 ? '#10b981' : '#ef4444')}
      </div>` : ''}
    </div>
  ` : ''}

  ${rentByBedHtml ? `<h2>Rent by Bedroom</h2><div class="grid-4">${rentByBedHtml}</div>` : ''}

  ${signalsHtml ? `<h2>Market Signals</h2><div class="grid-6">${signalsHtml}</div>` : ''}

  ${livabilityHtml ? `<h2>Livability Scores</h2><div style="border:1px solid #e7e5e4;border-radius:8px;padding:10px 14px;background:#fafaf9" class="keep-together">${livabilityHtml}</div>` : ''}

  ${crimeHtml ? `<h2>Crime Index</h2>${crimeHtml}` : ''}

  ${splitAffordHtml ? `<h2>Household &amp; Affordability</h2>${splitAffordHtml}` : ''}

  ${activityHtml ? `<h2>Market Activity</h2>${activityHtml}` : ''}

  ${(data.rent_by_type && data.rent_by_type.length > 0) || (data.sale_by_type && data.sale_by_type.length > 0) ? `
    <h2>By Property Type</h2>
    <div class="grid-2">
      ${data.rent_by_type && data.rent_by_type.length > 0 ? `<div><div style="font-size:9.5pt;color:#57534e;margin-bottom:6px;font-weight:500">Rental Market</div>${propTypeTable(data.rent_by_type, 'Median Rent')}</div>` : ''}
      ${data.sale_by_type && data.sale_by_type.length > 0 ? `<div><div style="font-size:9.5pt;color:#57534e;margin-bottom:6px;font-weight:500">Sale Market</div>${propTypeTable(data.sale_by_type, 'Median Price')}</div>` : ''}
    </div>
  ` : ''}

  ${permitsHtml ? `<h2>Supply Pipeline</h2>${permitsHtml}` : ''}

  ${aiSignalsHtml ? `<h2>Key Signals</h2><ul>${aiSignalsHtml}</ul>` : ''}

  ${data.ai_market_overview ? `<h2>Market Overview</h2><div class="narrative"><p>${esc(data.ai_market_overview)}</p></div>` : ''}
  ${data.ai_demand_analysis ? `<h2>Demand Analysis</h2><div class="narrative"><p>${esc(data.ai_demand_analysis)}</p></div>` : ''}
  ${data.ai_supply_risk ? `<h2>Supply &amp; Risk</h2><div class="narrative"><p>${esc(data.ai_supply_risk)}</p></div>` : ''}
  ${data.ai_economic_context ? `<h2>Economic Context</h2><div class="narrative"><p>${esc(data.ai_economic_context)}</p></div>` : ''}
  ${data.ai_investment_outlook ? `<h2>12-24 Month Outlook</h2><div class="narrative"><p>${esc(data.ai_investment_outlook)}</p></div>` : ''}

  <h2>Demographics &amp; Economy</h2>
  <table><tbody>${demographicsRows}</tbody></table>

  <div class="disclaimer">
    This report is generated from public and licensed market data combined with automated analysis. It is provided for informational purposes only and does not constitute investment advice. Viadomus is not a licensed broker or advisor. Always verify figures independently and consult a licensed professional before any investment decision.
  </div>
</body>
</html>`
}

export function marketHeaderFooter(data: ZipMarketSnapshot, generatedAt: string) {
  const location = data.city ? `${data.city}, ${data.state}` : `Zip ${data.zip}`
  const footerHtml = `
    <div style="width:100%;font-size:8pt;color:#78716c;font-family:-apple-system,BlinkMacSystemFont,sans-serif;padding:0 0.5in;display:flex;justify-content:space-between;align-items:center;">
      <div style="display:flex;align-items:center;gap:6px;">
        <svg width="14" height="14" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="vertical-align:-2px;">
          <rect width="32" height="32" rx="8" fill="#1e3a5f"/>
          <path d="M6 8 L16 24 L26 8 L26 28 L6 28 Z" fill="#3b82f6" fill-opacity="0.25"/>
          <path d="M6 8 L16 24 L26 8" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="26" cy="8" r="2.5" fill="white"/>
        </svg>
        <span>viadomus.io</span>
        <span style="color:#d6d3d1;">·</span>
        <span>${esc(location)} ${esc(data.zip)}</span>
      </div>
      <div>
        <span>Generated ${esc(generatedAt)}</span>
        <span style="color:#d6d3d1;"> · </span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    </div>
  `
  return { footerHtml, headerHtml: '<div></div>' }
}
