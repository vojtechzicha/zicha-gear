import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { deleteSession } from '@/lib/auth/session'
import { SESSION_COOKIE_NAME, getExpiredCookieOptions } from '@/lib/auth/cookies'

export async function POST(request: Request) {
  const id = (await cookies()).get(SESSION_COOKIE_NAME)?.value
  if (id) await deleteSession(id)
  const res = NextResponse.redirect(new URL('/login', request.url), 303)
  res.cookies.set(SESSION_COOKIE_NAME, '', getExpiredCookieOptions())
  return res
}
