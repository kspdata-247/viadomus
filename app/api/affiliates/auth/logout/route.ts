import { NextResponse } from 'next/server'
import { clearAffiliateSession } from '@/lib/affiliate-auth/session'

export const runtime = 'nodejs'

export async function POST() {
  await clearAffiliateSession()
  return NextResponse.json({ success: true })
}
