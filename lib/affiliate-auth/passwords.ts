import bcrypt from 'bcryptjs'

const BCRYPT_COST = 12

export async function hashPassword(plain: string): Promise<string> {
  if (plain.length < 8) throw new Error('Password must be at least 8 characters')
  return bcrypt.hash(plain, BCRYPT_COST)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!plain || !hash) return false
  return bcrypt.compare(plain, hash)
}

/**
 * Generate a cryptographically-random token for password reset / first-time set.
 * 32 bytes -> 64-char hex string. Stored directly in DB; we don't hash it because
 * it's single-use, time-boxed, and never logged.
 */
export function generateResetToken(): string {
  // crypto.randomUUID is not long enough; use randomBytes for 32 bytes of entropy.
  const crypto = require('crypto')
  return crypto.randomBytes(32).toString('hex')
}

/** Time-box: set-password tokens last 7 days, reset-password tokens last 1 hour */
export const SET_PASSWORD_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000
export const RESET_PASSWORD_TOKEN_TTL_MS = 60 * 60 * 1000
