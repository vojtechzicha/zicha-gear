import { NextRequest, NextResponse } from 'next/server'
import { exchangeCodeForTokens, decodeIdToken } from '@/lib/auth/microsoft'
import { createSession } from '@/lib/auth/session'
import { getAuthConfig } from '@/lib/auth/config'
import { isAllowedEmail } from '@/lib/auth/allowlist'
import {
  OAUTH_STATE_COOKIE_NAME,
  RETURN_TO_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  getExpiredCookieOptions,
  getSessionCookieOptions,
} from '@/lib/auth/cookies'

export async function GET(request: NextRequest) {
  const origin = getAuthConfig().azureRedirectOrigin
  const go = (path: string) => NextResponse.redirect(`${origin}${path}`)
  const q = request.nextUrl.searchParams
  if (q.get('error')) return go('/login?error=oauth')
  const code = q.get('code')
  const state = q.get('state')
  if (!code || !state) return go('/login?error=missing_params')
  if (request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value !== state) return go('/login?error=invalid_state')

  try {
    const tokens = await exchangeCodeForTokens(code)
    const user = tokens.id_token ? decodeIdToken(tokens.id_token) : {}
    if (!isAllowedEmail(user.email)) return go('/login?error=unauthorized')
    const sessionId = await createSession(tokens, user)
    const back = request.cookies.get(RETURN_TO_COOKIE_NAME)?.value
    const res = go(back && back.startsWith('/') && !back.startsWith('//') ? back : '/')
    res.cookies.set(SESSION_COOKIE_NAME, sessionId, getSessionCookieOptions())
    res.cookies.set(OAUTH_STATE_COOKIE_NAME, '', getExpiredCookieOptions())
    res.cookies.set(RETURN_TO_COOKIE_NAME, '', getExpiredCookieOptions())
    return res
  } catch (err) {
    console.error('OAuth callback failed:', err instanceof Error ? err.message : err)
    return go('/login?error=callback_failed')
  }
}
