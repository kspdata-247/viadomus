import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY!)

const FROM = 'Viadomus <noreply@viadomus.io>'

function getBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'https://viadomus.vercel.app'
}

export async function sendSetPasswordEmail(opts: {
  email: string
  name?: string | null
  token: string
}) {
  const url = `${getBaseUrl()}/affiliates/set-password?token=${opts.token}`
  const greeting = opts.name ? `Hi ${opts.name.split(' ')[0]},` : 'Hello,'
  return resend.emails.send({
    from: FROM,
    to: opts.email,
    subject: 'Set your Viadomus affiliate password',
    html: `
      <div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:560px;margin:0 auto;color:#1c1917;line-height:1.6;">
        <p>${greeting}</p>
        <p>Your Viadomus affiliate account has been approved. To access your affiliate dashboard, set a password using the link below.</p>
        <table cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;"><tr><td style="border-radius:8px;background:#3b82f6;"><a href="${url}" target="_blank" style="display:inline-block;padding:12px 28px;color:#ffffff;text-decoration:none;font-weight:600;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:14px;border-radius:8px;">Set your password</a></td></tr></table>
        <p style="color:#78716c;font-size:14px;">This link expires in 7 days. If you didn't expect this email, ignore it.</p>
        <p style="color:#78716c;font-size:14px;">Or paste this URL into your browser:<br/>${url}</p>
      </div>
    `,
  })
}

export async function sendResetPasswordEmail(opts: {
  email: string
  name?: string | null
  token: string
}) {
  const url = `${getBaseUrl()}/affiliates/reset-password?token=${opts.token}`
  const greeting = opts.name ? `Hi ${opts.name.split(' ')[0]},` : 'Hello,'
  return resend.emails.send({
    from: FROM,
    to: opts.email,
    subject: 'Reset your Viadomus affiliate password',
    html: `
      <div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:560px;margin:0 auto;color:#1c1917;line-height:1.6;">
        <p>${greeting}</p>
        <p>You requested a password reset for your Viadomus affiliate account. Click below to choose a new password.</p>
        <table cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;"><tr><td style="border-radius:8px;background:#3b82f6;"><a href="${url}" target="_blank" style="display:inline-block;padding:12px 28px;color:#ffffff;text-decoration:none;font-weight:600;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:14px;border-radius:8px;">Reset password</a></td></tr></table>
        <p style="color:#78716c;font-size:14px;">This link expires in 1 hour. If you didn't request this, you can safely ignore it.</p>
        <p style="color:#78716c;font-size:14px;">Or paste this URL into your browser:<br/>${url}</p>
      </div>
    `,
  })
}
