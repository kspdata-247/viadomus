const RENTCAST_API_KEY = process.env.RENTCAST_API_KEY!
const BASE = 'https://api.rentcast.io/v1'

export interface PropertyTypeData {
  type: string
  median: number
  avg: number
  dom: number
  listings: number
}

export interface RentCastMarketData {
  // Rental
  median_rent: number | null
  avg_rent: number | null
  rent_dom: number | null
  active_rentals: number | null
  new_rental_listings: number | null
  // Rent by bedroom
  median_rent_studio: number | null
  median_rent_1bed: number | null
  median_rent_2bed: number | null
  median_rent_3bed: number | null
  median_rent_4bed: number | null
  // Rent history for sparkline
  rent_history_values: number[]
  rent_history_labels: string[]
  rent_yoy_pct: number | null
  // Rent by property type
  rent_by_type: PropertyTypeData[]
  // Sale
  median_sale_price: number | null
  avg_sale_price: number | null
  sale_dom: number | null
  active_listings: number | null
  new_listings: number | null
  // Sale history for sparkline
  price_history_values: number[]
  price_history_labels: string[]
  price_yoy_pct: number | null
  // Sale by property type
  sale_by_type: PropertyTypeData[]
  // Price per sqft
  price_per_sqft: number | null
  rent_per_sqft: number | null
  // Gross yield
  gross_yield: number | null
}

export async function getRentCastMarketData(zip: string): Promise<RentCastMarketData | null> {
  try {
    const [rentalRes, saleRes] = await Promise.all([
      fetch(`${BASE}/markets?zipCode=${zip}&dataType=Rental&historyMonths=24`, {
        headers: { 'X-Api-Key': RENTCAST_API_KEY },
      }),
      fetch(`${BASE}/markets?zipCode=${zip}&dataType=Sale&historyMonths=24`, {
        headers: { 'X-Api-Key': RENTCAST_API_KEY },
      }),
    ])

    const rentalJson = rentalRes.ok ? await rentalRes.json() : null
    const saleJson = saleRes.ok ? await saleRes.json() : null

    const rental = rentalJson?.rentalData ?? null
    const sale = saleJson?.saleData ?? null

    // --- Rent by bedroom ---
    const byBed = rental?.dataByBedrooms ?? []
    const bedMap: Record<number, number> = {}
    for (const b of byBed) {
      if (b.medianRent) bedMap[b.bedrooms] = b.medianRent
    }

    // --- Rent by property type ---
    const rent_by_type: PropertyTypeData[] = (rental?.dataByPropertyType ?? [])
      .filter((t: any) => t.propertyType !== 'Land' && t.medianRent)
      .map((t: any) => ({
        type: t.propertyType,
        median: t.medianRent,
        avg: t.averageRent,
        dom: Math.round(t.averageDaysOnMarket ?? 0),
        listings: t.totalListings,
      }))

    // --- Sale by property type ---
    const sale_by_type: PropertyTypeData[] = (sale?.dataByPropertyType ?? [])
      .filter((t: any) => t.propertyType !== 'Land' && t.medianPrice)
      .map((t: any) => ({
        type: t.propertyType,
        median: t.medianPrice,
        avg: t.averagePrice,
        dom: Math.round(t.averageDaysOnMarket ?? 0),
        listings: t.totalListings,
      }))

    // --- Rent history sparkline ---
    const rentHistory = rental?.history ?? {}
    const rentKeys = Object.keys(rentHistory).sort()
    const rent_history_values = rentKeys.map(k => rentHistory[k].medianRent).filter(Boolean)
    const rent_history_labels = rentKeys

    // --- Rent YoY ---
    let rent_yoy_pct: number | null = null
    if (rentKeys.length >= 2) {
      const latest = rentHistory[rentKeys[rentKeys.length - 1]]?.medianRent
      const earliest = rentHistory[rentKeys[0]]?.medianRent
      if (latest && earliest) {
        rent_yoy_pct = parseFloat(((latest - earliest) / earliest * 100).toFixed(2))
      }
    }

    // --- Sale history sparkline ---
    const saleHistory = sale?.history ?? {}
    const saleKeys = Object.keys(saleHistory).sort()
    const price_history_values = saleKeys.map(k => saleHistory[k].medianPrice).filter(Boolean)
    const price_history_labels = saleKeys

    // --- Price YoY ---
    let price_yoy_pct: number | null = null
    if (saleKeys.length >= 2) {
      const latest = saleHistory[saleKeys[saleKeys.length - 1]]?.medianPrice
      const earliest = saleHistory[saleKeys[0]]?.medianPrice
      if (latest && earliest) {
        price_yoy_pct = parseFloat(((latest - earliest) / earliest * 100).toFixed(2))
      }
    }

    // --- Gross yield ---
    const medianRent = rental?.medianRent ?? null
    const medianPrice = sale?.medianPrice ?? null
    let gross_yield: number | null = null
    if (medianRent && medianPrice) {
      gross_yield = parseFloat(((medianRent * 12 / medianPrice) * 100).toFixed(2))
    }

    return {
      // Rental
      median_rent: rental?.medianRent ?? null,
      avg_rent: rental?.averageRent ?? null,
      rent_dom: rental?.averageDaysOnMarket ?? null,
      active_rentals: rental?.totalListings ?? null,
      new_rental_listings: rental?.newListings ?? null,
      // Rent by bedroom
      median_rent_studio: bedMap[0] ?? null,
      median_rent_1bed: bedMap[1] ?? null,
      median_rent_2bed: bedMap[2] ?? null,
      median_rent_3bed: bedMap[3] ?? null,
      median_rent_4bed: bedMap[4] ?? null,
      // Rent history
      rent_history_values,
      rent_history_labels,
      rent_yoy_pct,
      // Rent by type
      rent_by_type,
      // Sale
      median_sale_price: sale?.medianPrice ?? null,
      avg_sale_price: sale?.averagePrice ?? null,
      sale_dom: sale?.averageDaysOnMarket ?? null,
      active_listings: sale?.totalListings ?? null,
      new_listings: sale?.newListings ?? null,
      // Sale history
      price_history_values,
      price_history_labels,
      price_yoy_pct,
      // Sale by type
      sale_by_type,
      // Price per sqft
      price_per_sqft: sale?.averagePricePerSquareFoot ?? null,
      rent_per_sqft: rental?.averageRentPerSquareFoot ?? null,
      // Gross yield
      gross_yield,
    }
  } catch (err) {
    console.error('RentCast error:', err)
    return null
  }
}

export async function getPropertyAVM(address: string): Promise<{ price: number; priceRangeLow: number; priceRangeHigh: number } | null> {
  try {
    const encoded = encodeURIComponent(address)
    const res = await fetch(`${BASE}/avm/value?address=${encoded}`, {
      headers: { 'X-Api-Key': RENTCAST_API_KEY },
    })
    if (!res.ok) return null
    const data = await res.json()
    return { price: data.price, priceRangeLow: data.priceRangeLow, priceRangeHigh: data.priceRangeHigh }
  } catch {
    return null
  }
}

export async function getRentalEstimate(address: string, bedrooms?: number): Promise<{ rent: number; rentRangeLow: number; rentRangeHigh: number } | null> {
  try {
    const encoded = encodeURIComponent(address)
    const bedroomParam = bedrooms ? `&bedrooms=${bedrooms}` : ''
    const res = await fetch(`${BASE}/avm/rent/long-term?address=${encoded}${bedroomParam}`, {
      headers: { 'X-Api-Key': RENTCAST_API_KEY },
    })
    if (!res.ok) return null
    const data = await res.json()
    return { rent: data.rent, rentRangeLow: data.rentRangeLow, rentRangeHigh: data.rentRangeHigh }
  } catch {
    return null
  }
}
