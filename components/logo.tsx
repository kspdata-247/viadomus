export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="8" fill="#1e3a5f"/>
      <path d="M6 8 L16 24 L26 8 L26 28 L6 28 Z" fill="#3b82f6" fillOpacity="0.25"/>
      <path d="M6 8 L16 24 L26 8" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="6" cy="8" r="2" fill="#60a5fa" fillOpacity="0.7"/>
      <circle cx="16" cy="24" r="2" fill="#60a5fa"/>
      <circle cx="26" cy="8" r="2.5" fill="white"/>
    </svg>
  )
}
