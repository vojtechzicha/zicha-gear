import type { PlaceNode } from '@/lib/gear/queries'
import { wallPaths, type RoomPlan } from '@/lib/gear/plan'

type Plan = { rects?: number[][]; label?: number[]; outdoor?: boolean; openTo?: string; viewBox?: number[] }

/** Rooms of a home drawn from their stored geometry; each room links to its place page. */
export function FloorPlan({ site, rooms, countLabel }: { site: PlaceNode; rooms: PlaceNode[]; countLabel: (n: number) => string }) {
  const sitePlan = (site.plan ?? {}) as Plan
  const drawn = rooms.filter((r) => Array.isArray((r.plan as Plan | null)?.rects))
  if (!drawn.length) return null
  const keyOf = new Map(drawn.map((r) => [r.key ?? r.id, r.id]))
  const plans: RoomPlan[] = drawn.map((r) => {
    const p = r.plan as Plan
    return { id: r.id, rects: p.rects!, outdoor: p.outdoor, openTo: p.openTo ? keyOf.get(`place:${p.openTo}`) : undefined }
  })
  const { walls, open } = wallPaths(plans)
  const vb = sitePlan.viewBox ?? [0, 0, 80, 80]
  return (
    <svg className="plan" viewBox={vb.join(' ')} role="img" aria-label={site.name} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {drawn.map((r) => {
        const p = r.plan as Plan
        const [lx, ly] = p.label ?? p.rects![0]
        return (
          <a key={r.id} href={`/places/${r.id}`} aria-label={`${r.name}, ${countLabel(r.totalCount)}`}>
            {p.rects!.map(([x, y, w, h], i) => (
              <rect key={i} className={p.outdoor ? 'room outdoor' : 'room'} x={x} y={y} width={w} height={h} />
            ))}
            {p.outdoor && p.rects![0][2] < p.rects![0][3] ? (
              <text transform={`translate(${p.rects![0][0] + p.rects![0][2] / 2 + 0.6} ${p.rects![0][1] + p.rects![0][3] / 2}) rotate(-90)`} textAnchor="middle" fontSize={1.9} fontWeight={650}>
                {r.name}
              </text>
            ) : (
              <>
                <text x={lx} y={ly} fontSize={1.9} fontWeight={650}>{r.name}</text>
                {r.totalCount > 0 && <text x={lx} y={ly + 2.2} fontSize={1.5} style={{ fill: 'var(--mut)' }}>{countLabel(r.totalCount)}</text>}
              </>
            )}
          </a>
        )
      })}
      <path className="wall" d={walls} />
      <path className="open" d={open} />
    </svg>
  )
}
