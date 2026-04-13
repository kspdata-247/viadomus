import { Resend } from 'resend'

export const resend = new Resend(process.env.RESEND_API_KEY!)
const FROM = 'Viadomus <hello@viadomus.io>'

export async function sendWelcomeEmail(email: string) {
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: 'Welcome to Viadomus',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:40px 20px">
        <h1 style="color:#1a1a1a;font-size:24px">Welcome to Viadomus</h1>
        <p style="color:#444;line-height:1.6">Real estate intelligence for investors who move fast.</p>
        <p style="color:#444;line-height:1.6">You now have access to AI-powered market reports for any US zip code. Start by entering a zip code you're interested in.</p>
        <a href="https://viadomus.io/dashboard/market" style="display:inline-block;background:#c2622a;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;margin-top:16px">Open Dashboard</a>
        <p style="color:#888;font-size:13px;margin-top:32px">Viadomus · viadomus.io</p>
      </div>
    `,
  })
}

export async function sendReportReadyEmail(email: string, zip: string) {
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: `Your market report for ${zip} is ready`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:40px 20px">
        <h1 style="color:#1a1a1a;font-size:24px">Market Report Ready</h1>
        <p style="color:#444;line-height:1.6">Your AI market analysis for zip code <strong>${zip}</strong> is ready to view.</p>
        <a href="https://viadomus.io/dashboard/market?zip=${zip}" style="display:inline-block;background:#c2622a;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;margin-top:16px">View Report</a>
        <p style="color:#888;font-size:13px;margin-top:32px">Viadomus · viadomus.io</p>
      </div>
    `,
  })
}

export async function sendTrialEndingEmail(email: string, daysLeft: number) {
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: `Your Viadomus trial ends in ${daysLeft} days`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:40px 20px">
        <h1 style="color:#1a1a1a;font-size:24px">Your trial ends soon</h1>
        <p style="color:#444;line-height:1.6">You have <strong>${daysLeft} days</strong> left on your Viadomus trial. Upgrade to keep full access to AI market reports and deal analysis.</p>
        <a href="https://viadomus.io/dashboard/billing" style="display:inline-block;background:#c2622a;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;margin-top:16px">Upgrade Now</a>
        <p style="color:#888;font-size:13px;margin-top:32px">Viadomus · viadomus.io</p>
      </div>
    `,
  })
}
