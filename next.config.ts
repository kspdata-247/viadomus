import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Leave these packages in node_modules at runtime instead of bundling them.
  // @sparticuz/chromium ships a native Chromium binary under its own directory
  // that puppeteer-core expects to find via a relative path; if Next.js relocates
  // it during bundling the path breaks and PDF export fails in production.
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],

  // Force Vercel to include the Chromium package binary files in the serverless
  // function bundle for PDF routes. Without this, Vercel's tracing strips the
  // binary directory because static analysis can't see that puppeteer-core will
  // read files from that path at runtime.
  outputFileTracingIncludes: {
    '/api/pdf/**': [
      './node_modules/@sparticuz/chromium/**',
    ],
  },
};

export default nextConfig;
