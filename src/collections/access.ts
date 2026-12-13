import type { Access } from 'payload'

// Single-user app: any signed-in user (the auth strategy already enforces ALLOWED_EMAILS) may do anything.
export const signedIn: Access = ({ req }) => Boolean(req.user)
export const fullAccess = { read: signedIn, create: signedIn, update: signedIn, delete: signedIn }
