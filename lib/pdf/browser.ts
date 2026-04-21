import type { Browser } from 'puppeteer-core'

// Local Mac Chrome vs Vercel serverless Chromium.
// Detected via VERCEL env var, which Vercel sets automatically on all runtimes.
export async function getBrowser(): Promise<Browser> {
  const isVercel = !!process.env.VERCEL

  if (isVercel) {
    const chromium = (await import('@sparticuz/chromium')).default
    const puppeteer = await import('puppeteer-core')
    return puppeteer.launch({
      args: chromium.args,
      defaultViewport: { width: 1280, height: 800 },
      executablePath: await chromium.executablePath(),
      headless: true,
    }) as unknown as Browser
  }

  // Local dev — use system Chrome. Override path via env if needed.
  const puppeteer = await import('puppeteer-core')
  const localPath =
    process.env.PUPPETEER_EXECUTABLE_PATH ||
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  return puppeteer.launch({
    executablePath: localPath,
    headless: true,
    args: ['--no-sandbox'],
  }) as unknown as Browser
}

export async function renderPdf(html: string, opts?: {
  headerHtml?: string
  footerHtml?: string
}): Promise<Buffer> {
  const browser = await getBrowser()
  try {
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'networkidle0' })
    const pdf = await page.pdf({
      format: 'Letter',
      printBackground: true,
      margin: { top: '0.6in', bottom: '0.7in', left: '0.5in', right: '0.5in' },
      displayHeaderFooter: !!(opts?.headerHtml || opts?.footerHtml),
      headerTemplate: opts?.headerHtml || '<div></div>',
      footerTemplate: opts?.footerHtml || '<div></div>',
    })
    return Buffer.from(pdf)
  } finally {
    await browser.close()
  }
}
