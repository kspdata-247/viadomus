import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

function generateCode(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10)
  const suffix = Math.random().toString(36).slice(2, 6)
  return `${base}_${suffix}`
}

export async function POST(req: NextRequest) {
  const { name, email, website, promotion_plan } = await req.json()

  if (!name || !email || !promotion_plan) {
    return NextResponse.json({ error: 'Name, email and promotion plan are required' }, { status: 400 })
  }

  const admin = createAdminClient()

  // Check if already applied
  const { data: existing } = await admin
    .from('affiliates')
    .select('id, status')
    .eq('email', email)
    .single()

  if (existing) {
    return NextResponse.json({
      error: existing.status === 'pending'
        ? 'An application with this email is already under review.'
        : 'This email is already registered in our affiliate program.'
    }, { status: 409 })
  }

  const code = generateCode(name)

  const { error } = await admin.from('affiliates').insert({
    name,
    email,
    website: website || null,
    promotion_plan,
    code,
    status: 'pending',
  })

  if (error) {
    console.error('Affiliate apply error:', error)
    return NextResponse.json({ error: 'Failed to submit application.' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
