import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminClient()

  // Check plan
  const { data: userData } = await admin.from('users').select('plan').eq('id', user.id).single()
  if (!userData || userData.plan !== 'pro') {
    return NextResponse.json({ error: 'API access requires Executive plan' }, { status: 403 })
  }

  // Generate key using Supabase function
  const { data: keyData } = await admin.rpc('generate_api_key')
  if (!keyData) return NextResponse.json({ error: 'Failed to generate key' }, { status: 500 })

  await admin.from('users').update({ api_key: keyData }).eq('id', user.id)

  return NextResponse.json({ api_key: keyData })
}
