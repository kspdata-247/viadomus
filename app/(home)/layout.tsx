'use client'
import { useEffect, Suspense } from 'react'
import { ReferralTracker } from '@/components/referral-tracker'

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const html = document.documentElement
    const savedTheme = localStorage.getItem('theme')
    const wasDark = html.classList.contains('dark')
    
    // Force light on homepage
    html.classList.remove('dark')
    html.style.colorScheme = 'light'
    
    return () => {
      // Restore when leaving homepage
      html.style.colorScheme = ''
      if (savedTheme === 'dark' || wasDark) {
        html.classList.add('dark')
      }
    }
  }, [])

  return <div style={{background: 'white', minHeight: '100vh'}}><Suspense fallback={null}><ReferralTracker /></Suspense>{children}</div>
}
