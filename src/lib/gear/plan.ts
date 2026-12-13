// Floor plan walls from room rectangles on a unit grid (pure).
export type RoomPlan = { id: string; rects: number[][]; outdoor?: boolean; openTo?: string }

export function wallPaths(rooms: RoomPlan[]): { walls: string; open: string } {
  const cell = new Map<string, string>()
  const openPairs = new Set<string>()
  for (const r of rooms) {
    if (r.outdoor) continue
    if (r.openTo) { openPairs.add(`${r.id}|${r.openTo}`); openPairs.add(`${r.openTo}|${r.id}`) }
  }
  const idOf = new Map(rooms.map((r) => [r.id, r]))
  for (const r of rooms) {
    if (r.outdoor) continue
    for (const [x, y, w, h] of r.rects) for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) cell.set(`${i},${j}`, r.id)
  }
  let walls = ''
  let open = ''
  for (const [k, id] of cell) {
    const [x, y] = k.split(',').map(Number)
    const sides: [number, number, string][] = [
      [1, 0, `M${x + 1} ${y}v1`], [-1, 0, `M${x} ${y}v1`], [0, 1, `M${x} ${y + 1}h1`], [0, -1, `M${x} ${y}h1`],
    ]
    for (const [dx, dy, d] of sides) {
      const n = cell.get(`${x + dx},${y + dy}`)
      if (n === id) continue
      if (n && openPairs.has(`${id}|${n}`)) open += d
      else walls += d
    }
  }
  void idOf
  return { walls, open }
}
