export interface DealInputs {
  purchase_price: number
  down_payment_pct: number
  interest_rate: number
  loan_term_years: number
  estimated_rent: number
  property_tax_annual?: number
  insurance_annual?: number
  maintenance_pct?: number
  vacancy_rate?: number
  management_pct?: number
}

export interface DealMetrics {
  monthly_mortgage: number
  monthly_property_tax: number
  monthly_insurance: number
  monthly_maintenance: number
  monthly_vacancy_loss: number
  monthly_management: number
  total_monthly_expenses: number
  noi: number
  monthly_cashflow: number
  annual_cashflow: number
  cap_rate: number
  cash_on_cash: number
  grm: number
  down_payment: number
  total_cash_invested: number
}

export function calculateDeal(inputs: DealInputs): DealMetrics {
  const {
    purchase_price,
    down_payment_pct,
    interest_rate,
    loan_term_years,
    estimated_rent,
    property_tax_annual = purchase_price * 0.012,
    insurance_annual = purchase_price * 0.005,
    maintenance_pct = 0.01,
    vacancy_rate = 0.05,
    management_pct = 0.08,
  } = inputs

  const down_payment = purchase_price * (down_payment_pct / 100)
  const loan_amount = purchase_price - down_payment
  const monthly_rate = interest_rate / 100 / 12
  const n = loan_term_years * 12

  const monthly_mortgage = loan_amount > 0
    ? (loan_amount * monthly_rate * Math.pow(1 + monthly_rate, n)) / (Math.pow(1 + monthly_rate, n) - 1)
    : 0

  const monthly_property_tax = property_tax_annual / 12
  const monthly_insurance = insurance_annual / 12
  const monthly_maintenance = (purchase_price * maintenance_pct) / 12
  const monthly_vacancy_loss = estimated_rent * vacancy_rate
  const monthly_management = estimated_rent * management_pct

  const gross_monthly_income = estimated_rent
  const total_operating_expenses = monthly_property_tax + monthly_insurance + monthly_maintenance + monthly_vacancy_loss + monthly_management
  const noi = (gross_monthly_income - total_operating_expenses) * 12
  const total_monthly_expenses = total_operating_expenses + monthly_mortgage
  const monthly_cashflow = gross_monthly_income - total_monthly_expenses
  const annual_cashflow = monthly_cashflow * 12
  const cap_rate = (noi / purchase_price) * 100
  const total_cash_invested = down_payment + (purchase_price * 0.03) // closing costs estimate
  const cash_on_cash = (annual_cashflow / total_cash_invested) * 100
  const grm = purchase_price / (estimated_rent * 12)

  return {
    monthly_mortgage: Math.round(monthly_mortgage),
    monthly_property_tax: Math.round(monthly_property_tax),
    monthly_insurance: Math.round(monthly_insurance),
    monthly_maintenance: Math.round(monthly_maintenance),
    monthly_vacancy_loss: Math.round(monthly_vacancy_loss),
    monthly_management: Math.round(monthly_management),
    total_monthly_expenses: Math.round(total_monthly_expenses),
    noi: Math.round(noi),
    monthly_cashflow: Math.round(monthly_cashflow),
    annual_cashflow: Math.round(annual_cashflow),
    cap_rate: parseFloat(cap_rate.toFixed(2)),
    cash_on_cash: parseFloat(cash_on_cash.toFixed(2)),
    grm: parseFloat(grm.toFixed(1)),
    down_payment: Math.round(down_payment),
    total_cash_invested: Math.round(total_cash_invested),
  }
}

export function calculateInvestmentScore(metrics: DealMetrics, avmValue: number, purchasePrice: number): number {
  let score = 50

  // Cap rate (weight: 25)
  if (metrics.cap_rate >= 8) score += 25
  else if (metrics.cap_rate >= 6) score += 15
  else if (metrics.cap_rate >= 4) score += 5
  else score -= 10

  // Cash on cash (weight: 25)
  if (metrics.cash_on_cash >= 10) score += 25
  else if (metrics.cash_on_cash >= 6) score += 15
  else if (metrics.cash_on_cash >= 3) score += 5
  else score -= 10

  // Price vs AVM (weight: 25)
  const priceDiff = (purchasePrice / avmValue - 1) * 100
  if (priceDiff <= -10) score += 25
  else if (priceDiff <= 0) score += 10
  else if (priceDiff <= 10) score -= 5
  else score -= 20

  // Cashflow positive (weight: 25)
  if (metrics.monthly_cashflow >= 500) score += 25
  else if (metrics.monthly_cashflow >= 200) score += 15
  else if (metrics.monthly_cashflow >= 0) score += 5
  else score -= 15

  return Math.max(0, Math.min(100, score))
}
