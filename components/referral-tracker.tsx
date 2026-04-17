'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'

export function ReferralTracker() {
  const searchParams = useSearchParams()

  useEffect(() => {
    const ref = searchParams.get('ref')
    if (ref && /^[a-z0-9_]+$/.test(ref) && ref.length < 50) {
      // Set cookie for 30 days
      const expires = new Date()
      expires.setDate(expires.getDate() + 30)
      document.cookie = `vd_ref=${ref}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`

      // Track click
      fetch('/api/affiliates/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: ref }),
      }).catch(() => {})
    }
  }, [searchParams])

  return null
}
