// Load an inventory bundle (JSON, outside git) into the database through the shared import function.
//   pnpm seed <file.json> [--dry-run]
import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { importBundle } from '../src/lib/gear/import'

const file = process.argv[2]
if (!file) { console.error('Usage: pnpm seed <file.json> [--dry-run]'); process.exit(1) }
const dryRun = process.argv.includes('--dry-run')
const payload = await getPayload({ config })
const report = await importBundle(payload, JSON.parse(await readFile(file, 'utf8')), { dryRun })
console.log(dryRun ? 'Dry run:' : 'Imported:', JSON.stringify(report.byCollection))
process.exit(0)
