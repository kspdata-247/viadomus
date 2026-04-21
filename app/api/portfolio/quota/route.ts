import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ plan: 'free', limit: 0, used: 0, remaining: 0, saved: [] })

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('users')
    .select('plan, portfolio_limit, portfolio_used')
    .eq('id', user.id)
    .single()

  const { data: saved } = await admin
    .from('saved_markets')
    .select('zip')
    .eq('user_id', user.id)

  const limit = profile?.portfolio_limit ?? 0
  const used = profile?.portfolio_used ?? saved?.length ?? 0

  return NextResponse.json({
    plan: profile?.plan ?? 'free',
    limit,
    used,
    remaining: Math.max(0, limit - used),
    saved: (saved ?? []).map((s: any) => s.zip),
  })
}
