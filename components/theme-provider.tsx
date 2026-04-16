'use client'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
export function ThemeProvider({ children, forcedTheme }: { children: React.ReactNode, forcedTheme?: string }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="light" enableSystem={false} forcedTheme={forcedTheme}>
      {children}
    </NextThemesProvider>
  )
}
