'use client'
import { useEffect } from 'react'
import { useTheme } from 'next-themes'

function ForceLight({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme()
  useEffect(() => {
    setTheme('light')
  }, [setTheme])
  return <>{children}</>
}

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <ForceLight>{children}</ForceLight>
}
