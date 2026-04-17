import Link from 'next/link'

export const metadata = {
  title: 'Privacy Policy — Viadomus',
  description: 'Privacy Policy for Viadomus real estate intelligence platform.',
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white text-stone-900">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link href="/" className="text-sm text-blue-600 hover:underline mb-8 inline-block">← Back to Viadomus</Link>
        <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-stone-400 text-sm mb-12">Last updated: April 16, 2026</p>

        <div className="prose prose-stone max-w-none space-y-10 text-stone-600 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">1. Introduction</h2>
            <p>Viadomus ("we," "us," or "our") operates viadomus.io, a real estate market intelligence platform. This Privacy Policy explains how we collect, use, disclose, and protect information about you when you use our website and services (collectively, the "Service"). By using the Service, you agree to the collection and use of information in accordance with this policy.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">2. Information We Collect</h2>
            <h3 className="text-base font-semibold text-stone-800 mb-2">2.1 Information You Provide</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Account registration information: email address and password</li>
              <li>Google OAuth credentials if you choose to sign in with Google</li>
              <li>Property addresses and financial inputs you enter into the deal analyser</li>
              <li>Markets and notes you save to your portfolio</li>
              <li>Communications you send to us</li>
            </ul>
            <h3 className="text-base font-semibold text-stone-800 mt-4 mb-2">2.2 Information Collected Automatically</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Log data: IP address, browser type, pages visited, time and date of visits</li>
              <li>Usage data: features used, zip codes searched, reports generated, API calls made</li>
              <li>Device information: operating system, browser version</li>
              <li>Cookies and similar tracking technologies (see Section 7)</li>
            </ul>
            <h3 className="text-base font-semibold text-stone-800 mt-4 mb-2">2.3 Information from Third Parties</h3>
            <p>We integrate data from public and licensed third-party sources to power our market reports, including the U.S. Census Bureau, Federal Reserve Economic Data (FRED), Zillow public datasets, Bureau of Labor Statistics, FBI Uniform Crime Reporting, Walk Score, and OpenStreetMap. This data pertains to geographic markets and properties, not to individual users.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">3. How We Use Your Information</h2>
            <p>We use the information we collect to:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Create and manage your account</li>
              <li>Provide, operate, and improve the Service</li>
              <li>Process transactions and manage subscriptions via Stripe</li>
              <li>Generate market reports and deal analyses based on your inputs</li>
              <li>Track usage against your plan limits</li>
              <li>Send transactional emails (account confirmation, billing receipts)</li>
              <li>Respond to support inquiries</li>
              <li>Monitor and analyze usage patterns to improve the Service</li>
              <li>Detect, prevent, and address technical issues or fraudulent activity</li>
              <li>Comply with legal obligations</li>
            </ul>
            <p className="mt-3">We do not sell your personal information to third parties. We do not use your data to train machine learning models for external purposes.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">4. How We Share Your Information</h2>
            <p>We may share your information with:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li><strong>Supabase:</strong> our database and authentication provider, which stores your account data and usage records securely</li>
              <li><strong>Stripe:</strong> our payment processor, which handles subscription billing. Stripe's privacy policy governs their handling of payment data</li>
              <li><strong>Vercel:</strong> our hosting provider, which processes request logs</li>
              <li><strong>Anthropic:</strong> our AI provider, which processes prompts to generate market narratives and deal summaries. Inputs may include zip codes and property financial data but not personal identifiers</li>
              <li><strong>Law enforcement or legal process:</strong> when required by applicable law, regulation, or valid legal process</li>
              <li><strong>Business transfers:</strong> in connection with a merger, acquisition, or sale of assets, with appropriate confidentiality protections</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">5. Data Retention</h2>
            <p>We retain your account information for as long as your account is active. If you delete your account, we will delete or anonymize your personal data within 30 days, except where retention is required by law or for legitimate business purposes such as fraud prevention. Cached market data is retained independently of user accounts as it is not personally identifiable.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">6. Data Security</h2>
            <p>We implement industry-standard technical and organizational measures to protect your information, including encrypted data transmission (TLS), hashed password storage, row-level security in our database, and access controls limiting who can access production systems. However, no method of transmission over the internet or electronic storage is 100% secure. We cannot guarantee absolute security.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">7. Cookies</h2>
            <p>We use cookies and similar technologies to maintain your session, store your theme preference (light/dark mode), and analyze how the Service is used. We do not use third-party advertising cookies. You can control cookies through your browser settings, but disabling cookies may affect your ability to use certain features of the Service.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">8. Your Rights and Choices</h2>
            <p>Depending on your location, you may have the following rights:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li><strong>Access:</strong> request a copy of the personal data we hold about you</li>
              <li><strong>Correction:</strong> request correction of inaccurate data</li>
              <li><strong>Deletion:</strong> request deletion of your personal data</li>
              <li><strong>Portability:</strong> request your data in a machine-readable format</li>
              <li><strong>Opt-out of communications:</strong> unsubscribe from non-transactional emails at any time</li>
            </ul>
            <p className="mt-3">To exercise any of these rights, contact us at <a href="mailto:privacy@viadomus.io" className="text-blue-600 hover:underline">privacy@viadomus.io</a>. We will respond within 30 days.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">9. California Privacy Rights (CCPA)</h2>
            <p>If you are a California resident, you have additional rights under the California Consumer Privacy Act (CCPA), including the right to know what personal information we collect, the right to delete personal information, and the right to opt out of the sale of personal information. We do not sell personal information. To submit a CCPA request, contact us at <a href="mailto:privacy@viadomus.io" className="text-blue-600 hover:underline">privacy@viadomus.io</a>.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">10. Children's Privacy</h2>
            <p>The Service is not directed to children under the age of 13. We do not knowingly collect personal information from children under 13. If we become aware that a child under 13 has provided us with personal information, we will delete it promptly.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">11. Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We will notify you of material changes by posting the new policy on this page with an updated date and, where appropriate, by email. Your continued use of the Service after changes take effect constitutes your acceptance of the updated policy.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 mb-3">12. Contact Us</h2>
            <p>If you have questions about this Privacy Policy or our data practices, please contact us at:</p>
            <div className="mt-3 p-4 bg-stone-50 rounded-lg border border-stone-200">
              <p className="font-semibold text-stone-900">Viadomus</p>
              <p><a href="mailto:privacy@viadomus.io" className="text-blue-600 hover:underline">privacy@viadomus.io</a></p>
              <p>viadomus.io</p>
            </div>
          </section>

        </div>
      </div>
    </div>
  )
}
