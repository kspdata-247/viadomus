const RENTCAST_BASE = 'https://api.rentcast.io/v1'
const headers = () => ({
  'X-Api-Key': process.env.RENTCAST_API_KEY!,
  'Content-Type': 'application/json',
})

export async function getMarketStats(zip: string) {
  const res = await fetch(`${RENTCAST_BASE}/markets?zipCode=${zip}`, { headers: headers() })
  if (!res.ok) throw new Error(`RentCast markets error: ${res.status}`)
  return res.json()
}

export async function getPropertyAVM(address: string) {
  const encoded = encodeURIComponent(address)
  const res = await fetch(`${RENTCAST_BASE}/avm/value?address=${encoded}`, { headers: headers() })
  if (!res.ok) throw new Error(`RentCast AVM error: ${res.status}`)
  return res.json()
}

export async function getRentalEstimate(address: string, bedrooms?: number) {
  const encoded = encodeURIComponent(address)
  const bedsParam = bedrooms ? `&bedrooms=${bedrooms}` : ''
  const res = await fetch(`${RENTCAST_BASE}/avm/rent/long-term?address=${encoded}${bedsParam}`, { headers: headers() })
  if (!res.ok) throw new Error(`RentCast rental error: ${res.status}`)
  return res.json()
}

export async function getSaleListings(zip: string, limit = 10) {
  const res = await fetch(`${RENTCAST_BASE}/listings/sale?zipCode=${zip}&limit=${limit}`, { headers: headers() })
  if (!res.ok) throw new Error(`RentCast listings error: ${res.status}`)
  return res.json()
}
