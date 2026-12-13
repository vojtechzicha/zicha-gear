import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { cs } from '@payloadcms/translations/languages/cs'
import { en } from '@payloadcms/translations/languages/en'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Places } from './collections/Places'
import { Items } from './collections/Items'
import { Purchases } from './collections/Purchases'
import { Connections } from './collections/Connections'
import { ServiceEvents } from './collections/ServiceEvents'
import { Documents } from './collections/Documents'
import { Inventories } from './collections/Inventories'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · zicha-gear' },
    importMap: { baseDir: path.resolve(dirname) },
    components: { views: { login: { Component: './components/admin/AdminLogin' } } },
  },
  i18n: { supportedLanguages: { cs, en }, fallbackLanguage: 'cs' },
  collections: [Items, Places, Connections, Purchases, Documents, ServiceEvents, Inventories, Users],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: mongooseAdapter({ url: process.env.DATABASE_URI || '' }),
  sharp,
})
