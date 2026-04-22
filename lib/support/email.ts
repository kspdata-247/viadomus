import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY!)

const FROM = 'Viadomus Support <noreply@viadomus.io>'
const SUPPORT_INBOX = 'info@viadomus.io'

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Notifies the support inbox of a new ticket. Includes user context + content.
 * Sends FROM noreply@viadomus.io (verified), TO info@viadomus.io (inbox).
 */
export async function sendSupportTicketEmail(opts: {
  ticket_id: string
  email: string
  name?: string | null
  subject: string
  message: string
  category: string
  user_id?: string | null
  user_plan?: string | null
}) {
  const subject = `[${opts.category.toUpperCase()}] ${opts.subject}`
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:640px;margin:0 auto;color:#1c1917;line-height:1.6;">
      <p style="color:#78716c;font-size:13px;margin-bottom:16px;">New support ticket · ${escapeHtml(opts.category)}</p>
      <h2 style="margin:0 0 16px 0;font-size:18px;">${escapeHtml(opts.subject)}</h2>
      <table cellpadding="0" cellspacing="0" border="0" style="width:100%;background:#f5f5f4;border-radius:8px;padding:16px;margin-bottom:16px;">
        <tr><td style="padding:4px 0;color:#78716c;font-size:13px;width:120px;">From:</td><td style="padding:4px 0;font-size:13px;">${escapeHtml(opts.name || '—')} &lt;${escapeHtml(opts.email)}&gt;</td></tr>
        <tr><td style="padding:4px 0;color:#78716c;font-size:13px;">Plan:</td><td style="padding:4px 0;font-size:13px;">${escapeHtml(opts.user_plan || 'unknown')}</td></tr>
        <tr><td style="padding:4px 0;color:#78716c;font-size:13px;">User ID:</td><td style="padding:4px 0;font-size:13px;font-family:monospace;">${escapeHtml(opts.user_id || '—')}</td></tr>
        <tr><td style="padding:4px 0;color:#78716c;font-size:13px;">Ticket ID:</td><td style="padding:4px 0;font-size:13px;font-family:monospace;">${escapeHtml(opts.ticket_id)}</td></tr>
      </table>
      <p style="font-weight:600;margin-bottom:8px;">Message</p>
      <div style="background:#fff;border:1px solid #e7e5e4;border-radius:8px;padding:16px;white-space:pre-wrap;font-size:14px;">${escapeHtml(opts.message)}</div>
      <p style="color:#a8a29e;font-size:12px;margin-top:24px;">Reply directly to ${escapeHtml(opts.email)}</p>
    </div>
  `
  return resend.emails.send({
    from: FROM,
    to: SUPPORT_INBOX,
    replyTo: opts.email,
    subject,
    html,
  })
}

/**
 * Confirmation email sent to the user so they know the ticket was received.
 */
export async function sendSupportConfirmationEmail(opts: {
  email: string
  name?: string | null
  subject: string
}) {
  const greeting = opts.name ? `Hi ${opts.name.split(' ')[0]},` : 'Hello,'
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:560px;margin:0 auto;color:#1c1917;line-height:1.6;">
      <p>${greeting}</p>
      <p>We got your message about <strong>${escapeHtml(opts.subject)}</strong> and will reply as soon as we can.</p>
      <p>Usually within 1 business day. For urgent issues, reply to this email.</p>
      <p style="color:#78716c;font-size:14px;">— The Viadomus team</p>
    </div>
  `
  return resend.emails.send({
    from: FROM,
    to: opts.email,
    subject: `Re: ${opts.subject}`,
    html,
  })
}
