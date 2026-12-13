import type { PlaceNode } from '@/lib/gear/queries'

export function PlaceTree({ nodes, current, depth = 0 }: { nodes: PlaceNode[]; current?: string; depth?: number }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, paddingLeft: depth ? 14 : 0 }}>
      {nodes.map((n) => (
        <li key={n.id}>
          <a
            href={`/places/${n.id}`}
            aria-current={current === n.id ? 'page' : undefined}
            style={{
              display: 'flex', justifyContent: 'space-between', gap: 8, padding: '5px 8px', borderRadius: 4, textDecoration: 'none',
              fontWeight: n.kind === 'room' || n.kind === 'site' ? 600 : 400,
              background: current === n.id ? 'color-mix(in srgb, var(--tape) 35%, transparent)' : undefined,
            }}
          >
            <span>{n.name}</span>
            <span className="mut num" style={{ fontSize: 13 }}>{n.totalCount || ''}</span>
          </a>
          {n.children.length > 0 && <PlaceTree nodes={n.children} current={current} depth={depth + 1} />}
        </li>
      ))}
    </ul>
  )
}
