// Wiring sheet layout (pure, unit-tested): devices in columns by signal flow, ports as rows, cables as curves.

export type WNode = { id: string; title: string; sub?: string; tag?: string; href?: string; ghost?: string; ports: string[] }
export type WEdge = { id: string; from: string; fromPort?: string; to: string; toPort?: string; medium: string; label?: string; spec?: string }
export type Placed = WNode & { x: number; y: number; w: number; h: number; anchors: Record<string, { x: number; y: number }> }
export type Routed = WEdge & { d: string; mid: { x: number; y: number } }
export type Sheet = { width: number; height: number; nodes: Placed[]; edges: Routed[] }

export const G = { boxW: 210, colGap: 150, head: 46, row: 24, pad: 10, vGap: 28, margin: 24 }

const portKey = (p: string | undefined) => p || '·'

export function layoutSheet(nodes: WNode[], edges: WEdge[]): Sheet {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const es = edges.filter((e) => byId.has(e.from) && byId.has(e.to) && e.from !== e.to)

  // Columns by longest path from a source; capped so a cycle can't loop forever.
  const layer = new Map(nodes.map((n) => [n.id, 0]))
  for (let i = 0; i < nodes.length; i++) {
    let changed = false
    for (const e of es) {
      const want = (layer.get(e.from) ?? 0) + 1
      if (want > (layer.get(e.to) ?? 0) && want < nodes.length) { layer.set(e.to, want); changed = true }
    }
    if (!changed) break
  }
  // Then pull every non-sink right, next to what it feeds, so a source sits beside its switch, not columns away.
  const succ = new Map<string, string[]>()
  for (const e of es) succ.set(e.from, [...(succ.get(e.from) ?? []), e.to])
  for (const n of [...nodes].sort((a, b) => layer.get(b.id)! - layer.get(a.id)!)) {
    const next = succ.get(n.id)
    if (!next?.length) continue
    const want = Math.min(...next.map((m) => layer.get(m)!)) - 1
    if (want > layer.get(n.id)!) layer.set(n.id, want)
  }
  const cols: string[][] = []
  for (const n of [...nodes].sort((a, b) => a.title.localeCompare(b.title))) (cols[layer.get(n.id)!] ??= []).push(n.id)

  // Ports actually used, in the device's own order, inputs before outputs.
  const used = new Map<string, { inp: Set<string>; out: Set<string> }>()
  const u = (id: string) => used.get(id) ?? used.set(id, { inp: new Set(), out: new Set() }).get(id)!
  for (const e of es) { u(e.from).out.add(portKey(e.fromPort)); u(e.to).inp.add(portKey(e.toPort)) }
  const portsOf = (n: WNode) => {
    const s = u(n.id)
    const all = [...new Set([...n.ports, ...s.inp, ...s.out])].filter((p) => s.inp.has(p) || s.out.has(p))
    return [...all.filter((p) => s.inp.has(p) && !s.out.has(p)), ...all.filter((p) => s.out.has(p))]
  }

  // Order inside a column by the average position of what feeds it (two sweeps).
  const pos = new Map<string, number>()
  cols.forEach((c) => c?.forEach((id, i) => pos.set(id, i)))
  const avg = (l: number[], fallback: number) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : fallback)
  for (let sweep = 0; sweep < 4; sweep++) {
    const down = sweep % 2 === 0
    const order = down ? cols.map((_, i) => i).slice(1) : cols.map((_, i) => i).slice(0, -1).reverse()
    for (const c of order) {
      if (!cols[c]) continue
      const bary = (id: string) =>
        avg(down ? es.filter((e) => e.to === id).map((e) => pos.get(e.from) ?? 0) : es.filter((e) => e.from === id).map((e) => pos.get(e.to) ?? 0), pos.get(id)!)
      const b = new Map(cols[c].map((id) => [id, bary(id)]))
      cols[c].sort((x, y) => b.get(x)! - b.get(y)!)
      cols[c].forEach((id, i) => pos.set(id, i))
    }
  }

  const placed = new Map<string, Placed>()
  let height = 0
  cols.forEach((col, ci) => {
    let y = G.margin
    for (const id of col ?? []) {
      const n = byId.get(id)!
      const ports = portsOf(n)
      const h = G.head + Math.max(1, ports.length) * G.row + G.pad
      const x = G.margin + ci * (G.boxW + G.colGap)
      const anchors: Placed['anchors'] = {}
      const s = u(id)
      ports.forEach((p, i) => {
        const py = y + G.head + i * G.row + G.row / 2
        if (s.inp.has(p)) anchors[`in:${p}`] = { x, y: py }
        if (s.out.has(p)) anchors[`out:${p}`] = { x: x + G.boxW, y: py }
      })
      placed.set(id, { ...n, ports, x, y, w: G.boxW, h, anchors })
      y += h + G.vGap
    }
    height = Math.max(height, y)
  })

  const routed: Routed[] = es.map((e) => {
    const a = placed.get(e.from)!.anchors[`out:${portKey(e.fromPort)}`]
    const b = placed.get(e.to)!.anchors[`in:${portKey(e.toPort)}`]
    const dx = Math.max(50, (b.x - a.x) / 2)
    return { ...e, d: `M${a.x} ${a.y}C${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`, mid: { x: a.x + 34, y: a.y } }
  })
  const width = G.margin * 2 + Math.max(1, cols.length) * G.boxW + Math.max(0, cols.length - 1) * G.colGap
  return { width, height: height + G.margin - G.vGap, nodes: [...placed.values()], edges: routed }
}
