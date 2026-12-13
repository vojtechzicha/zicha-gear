import type { CollectionConfig } from 'payload'
import { parseCookies } from 'payload'
import { getSession } from '@/lib/auth/session'
import { isAllowedEmail, devBypassEmail } from '@/lib/auth/allowlist'
import { SESSION_COOKIE_NAME } from '@/lib/auth/cookies'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: { en: 'User', cs: 'Uživatel' }, plural: { en: 'Users', cs: 'Uživatelé' } },
  admin: { useAsTitle: 'email', group: { en: 'System', cs: 'Systém' } },
  auth: {
    disableLocalStrategy: true,
    strategies: [
      {
        name: 'microsoft-oauth',
        authenticate: async ({ payload, headers }) => {
          let email = devBypassEmail()
          if (!email) {
            const sessionId = parseCookies(headers).get(SESSION_COOKIE_NAME)
            if (!sessionId) return { user: null }
            const session = await getSession(sessionId)
            if (!session || !isAllowedEmail(session.email)) return { user: null }
            email = session.email
          }
          const found = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
          const user = found.docs[0] ?? (await payload.create({ collection: 'users', data: { email } }))
          return { user: { ...user, collection: 'users' as const } }
        },
      },
    ],
  },
  fields: [{ name: 'email', type: 'email', required: true, unique: true }],
}
