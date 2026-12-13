import { MongoClient, type Collection, type Db } from 'mongodb'
import type { SessionDoc } from '../auth/session'

// Raw driver access for things that live outside Payload (sign-in sessions). Domain data goes through Payload.
declare global {
  var _gearMongo: { client: MongoClient; db: Db } | undefined
}

function dbName(uri: string): string {
  try {
    return new URL(uri).pathname.slice(1).split('?')[0] || 'zicha-gear'
  } catch {
    return 'zicha-gear'
  }
}

function getDb(): Db {
  const uri = process.env.DATABASE_URI
  if (!uri) throw new Error('Missing DATABASE_URI in environment variables.')
  if (!global._gearMongo) {
    const client = new MongoClient(uri)
    void client.connect()
    global._gearMongo = { client, db: client.db(dbName(uri)) }
  }
  return global._gearMongo.db
}

export function getSessionsCollection(): Collection<SessionDoc> {
  return getDb().collection<SessionDoc>('sessions')
}
