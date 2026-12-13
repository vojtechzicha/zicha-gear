// Who may use the app. Single-user: ALLOWED_EMAILS, checked at sign-in and on every request.

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false
  const allowed = (process.env.ALLOWED_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return allowed.includes(email.toLowerCase())
}

/** Local development only: DEV_AUTH_BYPASS=1 signs in as the first allowed address (or dev@zicha-gear.test). */
export function devBypassEmail(): string | null {
  if (process.env.NODE_ENV === 'production' || process.env.DEV_AUTH_BYPASS !== '1') return null
  return (process.env.ALLOWED_EMAILS || '').split(',')[0]?.trim() || 'dev@zicha-gear.test'
}
