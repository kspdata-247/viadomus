import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Leave these packages in node_modules at runtime instead of bundling them.
  // @sparticuz/chromium ships a native Chromium binary under its own directory
  // that puppeteer-core expects to find via a relative path; if Next.js relocates
  // it during bundling the path breaks and PDF export fails in production.
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
};

export default nextConfig;
