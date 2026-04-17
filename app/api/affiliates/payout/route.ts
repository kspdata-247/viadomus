import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { paypal_email } = await req.json()
  if (!paypal_email) return NextResponse.json({ error: 'PayPal email required' }, { status: 400 })

  const admin = createAdminClient()
  const { error } = await admin
    .from('affiliates')
    .update({ paypal_email })
    .eq('email', user.email)

  if (error) return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  return NextResponse.json({ success: true })
}
