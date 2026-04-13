import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCensusHousingData } from '@/lib/data-sources/census'
import { getMortgageRate } from '@/lib/data-sources/fred'

// Top 50 US investment zip codes
const TOP_ZIPS = [
  '43215','43201','43202','43203','43204', // Columbus OH
  '37201','37203','37206','37207','37208', // Nashville TN
  '30301','30303','30306','30307','30308', // Atlanta GA
  '78701','78702','78703','78704','78705', // Austin TX
  '85001','85003','85004','85006','85007', // Phoenix AZ
  '80201','80203','80204','80205','80206', // Denver CO
  '77001','77002','77003','77004','77005', // Houston TX
  '28201','28202','28203','28204','28205', // Charlotte NC
  '32099','32202','32204','32205','32206', // Jacksonville FL
  '27601','27603','27604','27605','27606', // Raleigh NC
]

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createAdminClient()
  const mortgageRate = await getMortgageRate()
  const results = { success: 0, failed: 0, zips: [] as string[] }

  for (const zip of TOP_ZIPS) {
    try {
      const censusData = await getCensusHousingData(zip)
      const snapshot = {
        zip,
        median_rent: censusData?.median_rent,
        vacancy_rate: censusData?.vacancy_rate,
        renter_pct: censusData?.renter_pct,
        median_household_income: censusData?.median_household_income,
        mortgage_rate: mortgageRate,
        cached_at: new Date().toISOString(),
      }
      await admin.from('market_cache').upsert({ zip, data: snapshot, cached_at: snapshot.cached_at })
      results.success++
      results.zips.push(zip)
      await new Promise(r => setTimeout(r, 200)) // rate limit
    } catch {
      results.failed++
    }
  }

  return NextResponse.json(results)
}
