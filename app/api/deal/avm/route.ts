import { NextRequest, NextResponse } from 'next/server'
import { getPropertyAVM, getRentalEstimate } from '@/lib/data-sources/rentcast'

export async function POST(req: NextRequest) {
  const { address, bedrooms } = await req.json()
  if (!address) return NextResponse.json({ error: 'Address required' }, { status: 400 })

  const [avm, rental] = await Promise.allSettled([
    getPropertyAVM(address),
    getRentalEstimate(address, bedrooms),
  ])

  const avmData = avm.status === 'fulfilled' ? avm.value : null
  const rentalData = rental.status === 'fulfilled' ? rental.value : null

  if (!avmData && !rentalData) {
    return NextResponse.json({ error: 'No data found for this address' }, { status: 404 })
  }

  return NextResponse.json({
    purchase_price: avmData?.price ?? null,
    price_range_low: avmData?.priceRangeLow ?? null,
    price_range_high: avmData?.priceRangeHigh ?? null,
    monthly_rent: rentalData?.rent ?? null,
    rent_range_low: rentalData?.rentRangeLow ?? null,
    rent_range_high: rentalData?.rentRangeHigh ?? null,
  })
}
