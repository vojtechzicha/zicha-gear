import 'server-only'
import { payload } from '../payload'
import type { Connection, Item, Place } from '@/payload-types'

const id = (v: unknown): string | null => (v == null ? null : typeof v === 'object' ? String((v as { id: string }).id) : String(v))

export async function allPlaces(): Promise<Place[]> {
  const p = await payload()
  const r = await p.find({ collection: 'places', pagination: false, depth: 0, sort: 'order' })
  return r.docs
}

export type PlaceNode = Place & { children: PlaceNode[]; itemCount: number; totalCount: number }

/** Place tree with direct and total (subtree) item counts. Items with no place are counted separately. */
export async function placeTree(): Promise<{ roots: PlaceNode[]; byId: Map<string, PlaceNode>; unplaced: number }> {
  const p = await payload()
  const [places, items] = await Promise.all([
    allPlaces(),
    p.find({ collection: 'items', pagination: false, depth: 0, select: { place: true, status: true, quantity: true } }),
  ])
  const byId = new Map<string, PlaceNode>(places.map((pl) => [pl.id, { ...pl, children: [], itemCount: 0, totalCount: 0 }]))
  let unplaced = 0
  for (const it of items.docs) {
    if (it.status === 'sold' || it.status === 'disposed') continue
    const pid = id(it.place)
    const node = pid ? byId.get(pid) : undefined
    if (node) node.itemCount++
    else unplaced++
  }
  const roots: PlaceNode[] = []
  for (const n of byId.values()) {
    const parent = id(n.parent)
    if (parent && byId.has(parent)) byId.get(parent)!.children.push(n)
    else roots.push(n)
  }
  const total = (n: PlaceNode): number => (n.totalCount = n.itemCount + n.children.reduce((a, c) => a + total(c), 0))
  roots.forEach(total)
  const sort = (l: PlaceNode[]) => { l.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name)); l.forEach((c) => sort(c.children)) }
  sort(roots)
  return { roots, byId, unplaced }
}

export function subtreeIds(node: PlaceNode): string[] {
  return [node.id, ...node.children.flatMap(subtreeIds)]
}

export function breadcrumb(byId: Map<string, PlaceNode>, placeId: string | null): PlaceNode[] {
  const out: PlaceNode[] = []
  let cur = placeId ? byId.get(placeId) : undefined
  const guard = new Set<string>()
  while (cur && !guard.has(cur.id)) { guard.add(cur.id); out.unshift(cur); cur = id(cur.parent) ? byId.get(id(cur.parent)!) : undefined }
  return out
}

export async function itemsIn(placeIds: string[]): Promise<Item[]> {
  const p = await payload()
  const r = await p.find({ collection: 'items', pagination: false, depth: 0, where: { place: { in: placeIds } }, sort: 'name' })
  return r.docs
}

export async function itemsWhere(where: Record<string, unknown>, limit = 200): Promise<Item[]> {
  const p = await payload()
  const r = await p.find({ collection: 'items', limit, depth: 0, where: where as never, sort: 'name' })
  return r.docs
}

export async function getItem(itemId: string): Promise<Item | null> {
  const p = await payload()
  return p.findByID({ collection: 'items', id: itemId, depth: 1 }).catch(() => null)
}

/** Connections touching any of these items, with both ends populated. */
export async function connectionsFor(itemIds: string[]): Promise<Connection[]> {
  if (!itemIds.length) return []
  const p = await payload()
  const r = await p.find({
    collection: 'connections', pagination: false, depth: 1,
    where: { or: [{ from: { in: itemIds } }, { to: { in: itemIds } }] },
  })
  return r.docs
}

export async function serviceFor(itemId: string) {
  const p = await payload()
  return (await p.find({ collection: 'service-events', where: { item: { equals: itemId } }, sort: '-date', depth: 1, pagination: false })).docs
}

export async function counts() {
  const p = await payload()
  const live = { status: { not_in: ['sold', 'disposed'] } }
  const [items, noPurchase, withWarranty] = await Promise.all([
    p.count({ collection: 'items', where: live as never }),
    p.count({ collection: 'items', where: { and: [live, { kind: { equals: 'device' } }, { purchase: { exists: false } }] } as never }),
    p.find({ collection: 'items', where: { 'warranty.until': { exists: true } } as never, sort: 'warranty.until', depth: 0, limit: 50 }),
  ])
  return { items: items.totalDocs, noPurchase: noPurchase.totalDocs, warranties: withWarranty.docs }
}

export { id as relId }
