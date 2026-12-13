import { G, type Sheet } from '@/lib/gear/wiring'

const color = (m: string) => `var(--m-${m}, var(--m-other))`

export function WiringSheet({ sheet, mediaLabel, ariaLabel }: { sheet: Sheet; mediaLabel: (m: string) => string; ariaLabel: string }) {
  const media = [...new Set(sheet.edges.map((e) => e.medium))]
  return (
    <figure style={{ margin: 0 }}>
      <div className="panel" style={{ overflowX: 'auto' }}>
        <svg className="sheet" width={sheet.width} height={sheet.height} viewBox={`0 0 ${sheet.width} ${sheet.height}`} role="img" aria-label={ariaLabel} style={{ display: 'block', width: '100%', height: 'auto', maxWidth: sheet.width, minWidth: Math.min(sheet.width, 760) }}>
          {sheet.nodes.map((n) => {
            const body = (
              <g>
                <rect className={n.ghost ? 'box ghost' : 'box'} x={n.x} y={n.y} width={n.w} height={n.h} rx={4} />
                {!n.ghost && <rect className="head" x={n.x + 0.7} y={n.y + 0.7} width={n.w - 1.4} height={G.head - 6} rx={3} />}
                <text className="t" x={n.x + 10} y={n.y + 18}>{clip(n.title, 26)}</text>
                <text className="s" x={n.x + 10} y={n.y + 34}>{clip(n.ghost ?? n.sub ?? '', 30)}</text>
                {n.ports.map((p, i) => {
                  const y = n.y + G.head + i * G.row + G.row / 2 + 4
                  const out = Boolean(n.anchors[`out:${p}`])
                  return (
                    <text key={p} className="p" x={out ? n.x + n.w - 10 : n.x + 10} y={y} textAnchor={out ? 'end' : 'start'}>
                      {p === '·' ? '' : clip(p, 22)}
                    </text>
                  )
                })}
              </g>
            )
            return n.href ? <a key={n.id} href={n.href}>{body}</a> : <g key={n.id}>{body}</g>
          })}
          {sheet.edges.map((e) => <path key={`h${e.id}`} className="halo" d={e.d} />)}
          {sheet.edges.map((e) => (
            <g key={e.id} style={{ color: color(e.medium) }}>
              <path className="w" d={e.d} style={{ stroke: color(e.medium) }}>
                <title>{[e.label, mediaLabel(e.medium), e.spec].filter(Boolean).join(' – ')}</title>
              </path>
              {e.label && (
                <g>
                  <rect className="sleeve" x={e.mid.x - 17} y={e.mid.y - 9} width={34} height={18} rx={3} />
                  <text className="sl" x={e.mid.x} y={e.mid.y + 4} textAnchor="middle">{e.label}</text>
                </g>
              )}
            </g>
          ))}
          {sheet.nodes.flatMap((n) =>
            Object.values(n.anchors).map((a, i) => <circle key={`${n.id}${i}`} cx={a.x} cy={a.y} r={3} style={{ fill: 'var(--ink)' }} />),
          )}
        </svg>
      </div>
      <figcaption style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px', fontSize: 14, marginTop: 8 }} className="mut">
        {media.map((m) => (
          <span key={m}><span style={{ display: 'inline-block', width: 18, height: 3, background: color(m), verticalAlign: 'middle', marginRight: 6 }} />{mediaLabel(m)}</span>
        ))}
      </figcaption>
    </figure>
  )
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
