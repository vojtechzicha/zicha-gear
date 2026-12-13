import { z } from 'zod'
import type { Payload } from 'payload'
import {
  CATEGORIES, DOC_KINDS, ITEM_KINDS, ITEM_STATUSES, MEDIA, NETWORKS, PLACE_KINDS, SERVICE_KINDS, SOURCES, values,
} from '../../collections/labels'

// One validated way in for bulk data: the seed, the Alza/mail/Fakturoid imports and the Claude connector.
// Records are matched on `key` (stable, chosen by the importer) and updated in place, so re-running an import is safe.
// References between records use keys, not database ids.

const e = <T extends string>(o: { value: string }[]) => z.enum(values(o) as [T, ...T[]])
const key = z.string().min(1).max(120).regex(/^[a-z0-9][a-z0-9._:-]*$/, 'lowercase letters, digits, . _ : -')
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'YYYY-MM-DD')

const place = z.object({
  key, name: z.string().min(1), kind: e(PLACE_KINDS), parent: key.optional(), code: z.string().max(24).optional(),
  description: z.string().optional(), plan: z.record(z.string(), z.unknown()).optional(), order: z.number().optional(),
}).strict()

const document = z.object({
  key, title: z.string().min(1), kind: e(DOC_KINDS), date: date.optional(), url: z.string().url().optional(),
  onedrive: z.object({ itemId: z.string(), path: z.string().optional(), webUrl: z.string().optional(), mimeType: z.string().optional(), size: z.number().optional() }).optional(),
  notes: z.string().optional(),
}).strict()

const purchase = z.object({
  key, title: z.string().min(1), shop: z.string().optional(), orderNumber: z.string().optional(), date: date.optional(),
  total: z.number().optional(), totalExVat: z.number().optional(), currency: z.string().length(3).optional(), business: z.boolean().optional(),
  invoice: key.optional(), source: e(SOURCES).optional(), notes: z.string().optional(),
}).strict()

const item = z.object({
  key, name: z.string().min(1), kind: e(ITEM_KINDS), category: e(CATEGORIES).optional(), status: e(ITEM_STATUSES).optional(),
  brand: z.string().optional(), model: z.string().optional(), serial: z.string().optional(), place: key.optional(),
  quantity: z.number().int().min(0).optional(), spec: z.string().optional(),
  ports: z.array(z.object({ name: z.string().min(1), type: e(MEDIA).optional(), note: z.string().optional() }).strict()).optional(),
  network: z.object({ mac: z.string().optional(), ip: z.string().optional(), network: e(NETWORKS).optional(), clientName: z.string().optional() }).strict().optional(),
  purchase: key.optional(), price: z.number().optional(),
  warranty: z.object({ months: z.number().int().positive().optional(), startDate: date.optional(), until: date.optional(), notes: z.string().optional() }).strict().optional(),
  documents: z.array(key).optional(), photo: key.optional(), notes: z.string().optional(), source: e(SOURCES).optional(), placeGuessed: z.boolean().optional(),
}).strict()

const connection = z.object({
  key, from: key, fromPort: z.string().optional(), to: key, toPort: z.string().optional(), medium: e(MEDIA),
  label: z.string().optional(), spec: z.string().optional(), cable: key.optional(), notes: z.string().optional(),
}).strict()

const serviceEvent = z.object({
  key, item: key, kind: e(SERVICE_KINDS), date, title: z.string().min(1), cost: z.number().optional(), notes: z.string().optional(),
  documents: z.array(key).optional(),
}).strict()

export const bundleSchema = z.object({
  places: z.array(place).default([]),
  documents: z.array(document).default([]),
  purchases: z.array(purchase).default([]),
  items: z.array(item).default([]),
  connections: z.array(connection).default([]),
  serviceEvents: z.array(serviceEvent).default([]),
}).strict()

export type Bundle = z.input<typeof bundleSchema>
export type ImportReport = { created: number; updated: number; byCollection: Record<string, { created: number; updated: number }> }

type Slug = 'places' | 'documents' | 'purchases' | 'items' | 'connections' | 'service-events'

export async function importBundle(payload: Payload, input: unknown, opts: { dryRun?: boolean } = {}): Promise<ImportReport> {
  const b = bundleSchema.parse(input)
  checkRefs(b)
  const report: ImportReport = { created: 0, updated: 0, byCollection: {} }
  const ids = new Map<string, string>() // `${slug}:${key}` -> id

  const idOf = async (slug: Slug, k: string | undefined): Promise<string | undefined> => {
    if (!k) return undefined
    const cached = ids.get(`${slug}:${k}`)
    if (cached) return cached
    const found = await payload.find({ collection: slug, where: { key: { equals: k } }, limit: 1, depth: 0 })
    const id = found.docs[0]?.id as string | undefined
    if (id) ids.set(`${slug}:${k}`, id)
    if (!id && !opts.dryRun) throw new Error(`${slug} with key "${k}" not found`)
    return id
  }

  const upsert = async (slug: Slug, k: string, raw: Record<string, unknown>) => {
    const data = Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== undefined))
    const found = await payload.find({ collection: slug, where: { key: { equals: k } }, limit: 1, depth: 0 })
    const existing = found.docs[0] as { id: string } | undefined
    const tally = (report.byCollection[slug] ??= { created: 0, updated: 0 })
    if (existing) { tally.updated++; report.updated++ } else { tally.created++; report.created++ }
    if (opts.dryRun) { ids.set(`${slug}:${k}`, existing?.id ?? `dry:${k}`); return }
    const doc = existing
      ? await payload.update({ collection: slug, id: existing.id, data: data as never, depth: 0 })
      : await payload.create({ collection: slug, data: { ...data, key: k } as never, depth: 0 })
    ids.set(`${slug}:${k}`, String(doc.id))
  }

  // Places parent-first, so a child can point at a parent created in the same bundle.
  for (const p of sortParentsFirst(b.places)) {
    await upsert('places', p.key, { name: p.name, kind: p.kind, parent: await idOf('places', p.parent), code: p.code, description: p.description, plan: p.plan, order: p.order })
  }
  for (const d of b.documents) {
    await upsert('documents', d.key, { title: d.title, kind: d.kind, date: d.date, url: d.url, onedrive: d.onedrive, notes: d.notes })
  }
  for (const p of b.purchases) {
    await upsert('purchases', p.key, { ...omit(p, 'key', 'invoice'), invoice: await idOf('documents', p.invoice) })
  }
  for (const i of b.items) {
    await upsert('items', i.key, {
      ...omit(i, 'key', 'place', 'purchase', 'documents', 'photo'),
      place: await idOf('places', i.place),
      purchase: await idOf('purchases', i.purchase),
      documents: i.documents ? await Promise.all(i.documents.map((k) => idOf('documents', k))) : undefined,
      photo: await idOf('documents', i.photo),
    })
  }
  for (const c of b.connections) {
    await upsert('connections', c.key, {
      ...omit(c, 'key', 'from', 'to', 'cable'),
      from: await idOf('items', c.from), to: await idOf('items', c.to), cable: await idOf('items', c.cable),
    })
  }
  for (const s of b.serviceEvents) {
    await upsert('service-events', s.key, {
      ...omit(s, 'key', 'item', 'documents'),
      item: await idOf('items', s.item),
      documents: s.documents ? await Promise.all(s.documents.map((k) => idOf('documents', k))) : undefined,
    })
  }
  return report
}

function omit<T extends object, K extends keyof T>(o: T, ...k: K[]): Omit<T, K> {
  const r = { ...o }
  for (const x of k) delete r[x]
  return r
}

export function sortParentsFirst<T extends { key: string; parent?: string }>(list: T[]): T[] {
  const byKey = new Map(list.map((p) => [p.key, p]))
  const out: T[] = []
  const seen = new Set<string>()
  const visit = (p: T, trail: Set<string>) => {
    if (seen.has(p.key)) return
    if (trail.has(p.key)) throw new Error(`Place "${p.key}" is inside itself`)
    trail.add(p.key)
    const parent = p.parent ? byKey.get(p.parent) : undefined
    if (parent) visit(parent, trail)
    seen.add(p.key)
    out.push(p)
  }
  list.forEach((p) => visit(p, new Set()))
  return out
}

/** References to keys inside the bundle must exist in the bundle (references to existing records are checked at write time). */
function checkRefs(b: z.output<typeof bundleSchema>) {
  const dup = (name: string, keys: string[]) => {
    const s = new Set<string>()
    for (const k of keys) { if (s.has(k)) throw new Error(`Duplicate ${name} key "${k}"`); s.add(k) }
  }
  dup('place', b.places.map((x) => x.key)); dup('item', b.items.map((x) => x.key)); dup('connection', b.connections.map((x) => x.key))
  dup('purchase', b.purchases.map((x) => x.key)); dup('document', b.documents.map((x) => x.key))
}
