import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

const COOKIE_NAME = 'viadomus-affiliate-session'
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60 // 30 days

function getSecret(): Uint8Array {
  const secret = process.env.AFFILIATE_SESSION_SECRET
  if (!secret) {
    throw new Error('AFFILIATE_SESSION_SECRET is not set')
  }
  return new TextEncoder().encode(secret)
}

export interface AffiliateSessionPayload {
  affiliate_id: string
  email: string
}

/**
 * Signs a session JWT for the given affiliate and sets the HTTP-only cookie.
 * Call this immediately after a successful login or set-password.
 */
export async function setAffiliateSession(payload: AffiliateSessionPayload): Promise<void> {
  const token = await new SignJWT({
    affiliate_id: payload.affiliate_id,
    email: payload.email,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecret())

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
}

/**
 * Reads and verifies the affiliate session cookie.
 * Returns null if missing, expired, or tampered with.
 * Does NOT check if the affiliate is still active/approved — callers must verify that
 * separately against the affiliates table on each sensitive action.
 */
export async function getAffiliateSession(): Promise<AffiliateSessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null

  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ['HS256'] })
    if (
      typeof payload.affiliate_id === 'string' &&
      typeof payload.email === 'string'
    ) {
      return {
        affiliate_id: payload.affiliate_id,
        email: payload.email,
      }
    }
    return null
  } catch {
    // Invalid, expired, or tampered
    return null
  }
}

/**
 * Clears the affiliate session cookie. Called on logout.
 */
export async function clearAffiliateSession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}
