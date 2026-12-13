import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSession } from './session'
import { SESSION_COOKIE_NAME } from './cookies'
import { devBypassEmail, isAllowedEmail } from './allowlist'

export interface Viewer {
  email: string
  name?: string
  /** Microsoft Graph token for OneDrive; null in the local dev bypass. */
  accessToken: string | null
}

export async function getViewer(): Promise<Viewer | null> {
  const dev = devBypassEmail()
  if (dev) return { email: dev, accessToken: null }
  const id = (await cookies()).get(SESSION_COOKIE_NAME)?.value
  if (!id) return null
  const s = await getSession(id)
  if (!s || !isAllowedEmail(s.email)) return null
  return s
}

/** Every page and Server Action calls this; signed-out or not-allowed visitors go to /login. */
export async function requireViewer(): Promise<Viewer> {
  const v = await getViewer()
  if (!v) redirect('/login')
  return v
}
