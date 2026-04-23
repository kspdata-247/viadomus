export type Plan = 'free' | 'analyst' | 'pro'

export interface User {
  id: string
  email: string
  plan: Plan
  reports_used: number
  deals_used: number
  reports_limit: number
  deals_limit: number
  finder_used: number
  finder_limit: number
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
  ai_verdict?: string
  ai_market_overview?: string
  ai_demand_analysis?: string
  ai_supply_risk?: string
  ai_economic_context?: string
  ai_investment_outlook?: string
  // Zillow
  zori_rent?: number
  zori_rent_yoy_pct?: number
  zori_spark?: number[]
  zhvi_value?: number
  zhvi_value_yoy_pct?: number
  zhvi_spark?: number[]
  zhvi_labels?: string[]
  zori_labels?: string[]
  // Location
  city?: string
  county?: string
  state?: string
  lat?: number
  lon?: number
  // Population
  population?: number
  median_age?: number
  // Employment
  unemployment_rate?: number
  unemployment_month?: string
  // Walk Score
  walk_score?: number
  walk_description?: string
  transit_score?: number
  transit_description?: string
  transit_summary?: string
  bike_score?: number
  bike_description?: string
  // OSM Amenities
  schools_nearby?: number
  transit_stops?: number
  restaurants_nearby?: number
  parks_nearby?: number
  hospitals_nearby?: number
  // Crime
  violent_crime_rate?: number
  property_crime_rate?: number
  // Rent by bedroom
  median_rent_studio?: number
  median_rent_1bed?: number
  median_rent_2bed?: number
  median_rent_3bed?: number
  median_rent_4bed?: number
  // Building permits
  permits_latest?: number
  permits_date?: string
  permits_metro?: string
  permits_trend?: number[]
  permits_trend_dates?: string[]
  permits_national_trend?: number[]
  permits_national_latest?: number
  // Market activity (RentCast)
  rent_by_type?: Array<{ type: string; median: number; avg: number; dom: number; listings: number }>
  sale_by_type?: Array<{ type: string; median: number; avg: number; dom: number; listings: number }>
  price_per_sqft?: number
  rent_per_sqft?: number
  days_on_market?: number
  active_listings?: number
  new_listings?: number
  rent_dom?: number
  active_rentals?: number
  // Gross yield
  gross_yield?: number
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
  monthly_property_tax?: number
  monthly_insurance?: number
  monthly_maintenance?: number
  monthly_vacancy_loss?: number
  monthly_management?: number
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
  ai_recommendation?: 'buy' | 'pass' | 'negotiate' | string
  created_at?: string
  bedrooms?: number
  monthly_capex?: number
  dscr?: number
  ai_verdict?: string
  ai_market_context?: string
  ai_deal_assessment?: string
  ai_cashflow_analysis?: string
  ai_upsides?: string[]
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
  verdict?: string
  market_overview?: string
  demand_analysis?: string
  supply_risk?: string
  economic_context?: string
  investment_outlook?: string
}

export interface DealNarrativeAI {
  summary: string
  risks: string[]
  recommendation: 'buy' | 'pass' | 'negotiate'
}

export const PLAN_LIMITS: Record<Plan, {
  reports_limit: number
  deals_limit: number
  finder_limit: number
  portfolio_limit: number
  pdf_exports_limit: number
  api_limit_market: number
  api_limit_deal: number
  api_limit_search: number
}> = {
  free:    { reports_limit: 0,   deals_limit: 0,   finder_limit: 0,   portfolio_limit: 0,  pdf_exports_limit: 0,    api_limit_market: 0,    api_limit_deal: 0,    api_limit_search: 0 },
  analyst: { reports_limit: 25,  deals_limit: 15,  finder_limit: 10,  portfolio_limit: 5,  pdf_exports_limit: 0,    api_limit_market: 0,    api_limit_deal: 0,    api_limit_search: 0 },
  pro:     { reports_limit: 500, deals_limit: 200, finder_limit: 100, portfolio_limit: 20, pdf_exports_limit: 9999, api_limit_market: 2000, api_limit_deal: 1000, api_limit_search: 500 },
}

export const PLAN_PRICES: Record<Plan, { monthly: number; annual: number }> = {
  free:    { monthly: 0,   annual: 0 },
  analyst: { monthly: 89,  annual: 71 },
  pro:     { monthly: 149, annual: 119 },
}

export interface NationalBenchmarks {
  median_rent: number
  rent_yoy: number
  median_home_value: number
  value_yoy: number
  vacancy_rate: number
  unemployment_rate: number
  avg_walk_score: number
  rent_to_income_pct: number
  fetched_at: string
}
