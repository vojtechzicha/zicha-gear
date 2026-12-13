import crypto from 'crypto'
import { getSessionsCollection } from '../db/mongodb'
import { refreshAccessToken, type TokenResponse } from './microsoft'

export interface SessionDoc {
  _id: string
  accessToken: string
  refreshToken: string
  expiresAt: Date
  email: string
  name?: string
  createdAt: Date
}

export interface SessionInfo {
  email: string
  name?: string
  accessToken: string
}

const cache = new Map<string, { doc: SessionDoc; until: number }>()

export async function createSession(tokens: TokenResponse, user: { email?: string; name?: string }): Promise<string> {
  const _id = crypto.randomBytes(32).toString('hex')
  const doc: SessionDoc = {
    _id,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
    email: user.email || 'unknown',
    name: user.name,
    createdAt: new Date(),
  }
  await getSessionsCollection().insertOne(doc)
  cache.set(_id, { doc, until: Date.now() + 5 * 60_000 })
  return _id
}

/** The session with a valid Microsoft access token (refreshed when it is about to expire), or null. */
export async function getSession(id: string): Promise<SessionInfo | null> {
  const hit = cache.get(id)
  let doc = hit && hit.until > Date.now() ? hit.doc : ((await getSessionsCollection().findOne({ _id: id })) ?? undefined)
  if (!doc) return null
  if (new Date(doc.expiresAt).getTime() - 5 * 60_000 < Date.now()) {
    try {
      const t = await refreshAccessToken(doc.refreshToken)
      doc = { ...doc, accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt: new Date(Date.now() + t.expires_in * 1000) }
      await getSessionsCollection().updateOne(
        { _id: id },
        { $set: { accessToken: doc.accessToken, refreshToken: doc.refreshToken, expiresAt: doc.expiresAt } },
      )
    } catch {
      await deleteSession(id)
      return null
    }
  }
  cache.set(id, { doc, until: Date.now() + 5 * 60_000 })
  return { email: doc.email, name: doc.name, accessToken: doc.accessToken }
}

export async function deleteSession(id: string): Promise<void> {
  cache.delete(id)
  await getSessionsCollection().deleteOne({ _id: id })
}
