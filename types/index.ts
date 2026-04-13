export type Plan = 'free' | 'starter' | 'growth' | 'pro'

export interface User {
  id: string
  email: string
  plan: Plan
  reports_used: number
  deals_used: number
  reports_limit: number
  deals_limit: number
  stripe_customer_id?: string
  created_at: string
}

export interface ZipMarketSnapshot {
  zip: string
  // Redfin
  median_sale_price?: number
  median_sale_price_yoy?: number
  median_list_price?: number
  homes_sold?: number
  days_on_market?: number
  inventory?: number
  months_supply?: number
  sale_to_list_ratio?: number
  // Census
  median_rent?: number
  vacancy_rate?: number
  renter_pct?: number
  median_household_income?: number
  // FRED
  mortgage_rate?: number
  monthly_permits?: number
  // RentCast
  avg_rent?: number
  rent_by_bed?: Record<string, number>
  // AI
  investment_score?: number
  ai_headline?: string
  ai_sentiment?: 'bullish' | 'neutral' | 'bearish'
  ai_narrative?: string
  ai_key_signals?: string[]
  // Zillow
  zori_rent?: number
  zori_rent_yoy_pct?: number
  zori_spark?: number[]
  zhvi_value?: number
  zhvi_value_yoy_pct?: number
  zhvi_spark?: number[]
  zhvi_labels?: string[]
  zori_labels?: string[]
  cached_at?: string
}

export interface DealAnalysis {
  id?: string
  user_id?: string
  address: string
  purchase_price: number
  down_payment_pct: number
  interest_rate: number
  loan_term_years: number
  // AVM
  avm_value?: number
  avm_low?: number
  avm_high?: number
  // Rental
  estimated_rent?: number
  // Calculated
  monthly_mortgage?: number
  noi?: number
  monthly_cashflow?: number
  annual_cashflow?: number
  cap_rate?: number
  cash_on_cash?: number
  grm?: number
  investment_score?: number
  // AI
  ai_summary?: string
  ai_risks?: string[]
  ai_recommendation?: 'buy' | 'pass' | 'negotiate'
  created_at?: string
}

export interface RentCastMarketResponse {
  averageRent: number
  minRent: number
  maxRent: number
  totalProperties: number
  percentile_25?: number
  percentile_50?: number
  percentile_75?: number
}

export interface RentCastAvmResponse {
  price: number
  priceRangeLow: number
  priceRangeHigh: number
  latitude: number
  longitude: number
  comparables?: Array<{
    id: string
    formattedAddress: string
    price: number
    bedrooms: number
    bathrooms: number
    squareFootage: number
    distance: number
    correlation: number
  }>
}

export interface MarketReportAI {
  headline: string
  sentiment: 'bullish' | 'neutral' | 'bearish'
  narrative: string
  key_signals: string[]
}

export interface DealNarrativeAI {
  summary: string
  risks: string[]
  recommendation: 'buy' | 'pass' | 'negotiate'
}

export const PLAN_LIMITS: Record<Plan, { reports: number; deals: number }> = {
  free:    { reports: 3,         deals: 1 },
  starter: { reports: 30,        deals: 15 },
  growth:  { reports: 100,       deals: 50 },
  pro:     { reports: 999999,    deals: 999999 },
}

export const PLAN_PRICES: Record<Plan, number> = {
  free:    0,
  starter: 199,
  growth:  299,
  pro:     499,
}
