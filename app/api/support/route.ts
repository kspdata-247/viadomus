import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendSupportTicketEmail, sendSupportConfirmationEmail } from '@/lib/support/email'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VALID_CATEGORIES = ['general', 'bug', 'billing', 'feature']
const MAX_SUBJECT_LEN = 200
const MAX_MESSAGE_LEN = 10000
const RATE_LIMIT_WINDOW_MIN = 10
const RATE_LIMIT_MAX_TICKETS = 5

export async function POST(req: NextRequest) {
  // Auth: only logged-in users can submit
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'You must be signed in to contact support.' }, { status: 401 })

  // Parse + validate
  let body: any
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }) }

  const subject = String(body.subject || '').trim()
  const message = String(body.message || '').trim()
  const category = VALID_CATEGORIES.includes(body.category) ? body.category : 'general'

  if (!subject) return NextResponse.json({ error: 'Subject is required' }, { status: 400 })
  if (subject.length > MAX_SUBJECT_LEN) return NextResponse.json({ error: `Subject must be under ${MAX_SUBJECT_LEN} characters` }, { status: 400 })
  if (!message) return NextResponse.json({ error: 'Message is required' }, { status: 400 })
  if (message.length > MAX_MESSAGE_LEN) return NextResponse.json({ error: `Message must be under ${MAX_MESSAGE_LEN} characters` }, { status: 400 })

  const admin = createAdminClient()

  // Rate limit: max N tickets per user in the last X minutes
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MIN * 60 * 1000).toISOString()
  const { count: recentCount } = await admin
    .from('support_tickets')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gte('created_at', windowStart)

  if ((recentCount ?? 0) >= RATE_LIMIT_MAX_TICKETS) {
    return NextResponse.json(
      { error: `You've sent ${RATE_LIMIT_MAX_TICKETS} messages recently. Please wait a few minutes before sending another.` },
      { status: 429 }
    )
  }

  // Fetch user's plan + name for email context
  const { data: profile } = await admin
    .from('users')
    .select('email, plan')
    .eq('id', user.id)
    .single()

  const userEmail = profile?.email || user.email || 'unknown'
  const userPlan = profile?.plan || null
  // Name from user metadata if available (Google OAuth stores it there)
  const userName = (user.user_metadata as any)?.full_name || (user.user_metadata as any)?.name || null

  // Insert ticket
  const { data: ticket, error: insertError } = await admin
    .from('support_tickets')
    .insert({
      user_id: user.id,
      email: userEmail,
      name: userName,
      subject,
      message,
      category,
    })
    .select('id')
    .single()

  if (insertError || !ticket) {
    console.error('[support] insert failed:', insertError)
    return NextResponse.json({ error: 'Failed to submit. Please try again.' }, { status: 500 })
  }

  // Fire-and-forget emails (don't block response on email failure)
  try {
    await sendSupportTicketEmail({
      ticket_id: ticket.id,
      email: userEmail,
      name: userName,
      subject,
      message,
      category,
      user_id: user.id,
      user_plan: userPlan,
    })
  } catch (err) {
    console.error('[support] notification email failed:', err)
    // Don't fail the request — ticket is saved, we can still triage it manually
  }

  try {
    await sendSupportConfirmationEmail({
      email: userEmail,
      name: userName,
      subject,
    })
  } catch (err) {
    console.error('[support] user confirmation email failed:', err)
    // Non-fatal
  }

  return NextResponse.json({ success: true, ticket_id: ticket.id })
}
