import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {},
      },
    }
  )
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ limit: 0, used: 0, remaining: 0 }, { status: 200 })
  }
  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('users')
    .select('plan, pdf_exports_limit, pdf_exports_used')
    .eq('id', user.id)
    .single()
  const limit = profile?.pdf_exports_limit ?? 0
  const used = profile?.pdf_exports_used ?? 0
  return NextResponse.json({
    plan: profile?.plan ?? 'free',
    limit,
    used,
    remaining: Math.max(0, limit - used),
  })
}
