import type { Connection, Item } from '@/payload-types'
import { layoutSheet, type Sheet, type WEdge, type WNode } from './wiring'
import { relId, type PlaceNode } from './queries'

/** Wiring sheet for a set of items: their connections, with the far ends outside the set drawn as dashed boxes. */
export const FAMILIES = { av: ['hdmi', 'earc', 'rs232', 'audio', 'optical', 'other'], net: ['ethernet', 'usb', 'power'] } as const
export type Family = keyof typeof FAMILIES

export function sheetFor(items: Item[], conns: Connection[], places: Map<string, PlaceNode>, family?: Family): Sheet | null {
  if (family) conns = conns.filter((c) => (FAMILIES[family] as readonly string[]).includes(c.medium))
  const inside = new Set(items.map((i) => i.id))
  const nodes = new Map<string, WNode>()
  const add = (it: Item, ghost: boolean) => {
    if (nodes.has(it.id)) return
    const pl = relId(it.place)
    nodes.set(it.id, {
      id: it.id, title: it.name, sub: [it.brand, it.model].filter(Boolean).join(' ') || undefined, tag: it.tag ?? undefined,
      href: `/items/${it.id}`, ghost: ghost ? (pl ? places.get(pl)?.name : undefined) ?? '—' : undefined,
      ports: (it.ports ?? []).map((p) => p.name),
    })
  }
  const edges: WEdge[] = []
  for (const c of conns) {
    const a = c.from as Item, b = c.to as Item
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') continue
    if (!inside.has(a.id) && !inside.has(b.id)) continue
    add(a, !inside.has(a.id)); add(b, !inside.has(b.id))
    edges.push({ id: c.id, from: a.id, fromPort: c.fromPort ?? undefined, to: b.id, toPort: c.toPort ?? undefined, medium: c.medium, label: c.label ?? undefined, spec: c.spec ?? undefined })
  }
  return edges.length ? layoutSheet([...nodes.values()], edges) : null
}
