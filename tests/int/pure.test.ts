import { describe, expect, it } from 'vitest'
import { warrantyEnd, warrantyState, daysLeft } from '@/lib/gear/warranty'
import { layoutSheet } from '@/lib/gear/wiring'
import { sortParentsFirst, bundleSchema } from '@/lib/gear/import'
import { pickLocale } from '@/i18n/config'
import { wallPaths } from '@/lib/gear/plan'

describe('warranty', () => {
  it('adds months, clamping to the end of a shorter month', () => {
    expect(warrantyEnd('2026-01-31', 1)?.slice(0, 10)).toBe('2026-02-28')
    expect(warrantyEnd('2024-11-15', 24)?.slice(0, 10)).toBe('2026-11-15')
  })
  it('returns null without a start or months', () => {
    expect(warrantyEnd(null, 24)).toBeNull()
    expect(warrantyEnd('2026-01-01', 0)).toBeNull()
  })
  it('classifies state', () => {
    const now = new Date('2026-12-13')
    expect(warrantyState('2026-12-01', now)).toBe('expired')
    expect(warrantyState('2027-01-10', now)).toBe('ending')
    expect(warrantyState('2028-01-10', now)).toBe('active')
    expect(warrantyState(null, now)).toBe('none')
    expect(daysLeft('2026-12-23', now)).toBe(10)
  })
})

describe('wiring layout', () => {
  const n = (id: string, ports: string[] = []) => ({ id, title: id, ports })
  it('puts a source beside the switch it feeds and keeps edges going right', () => {
    const s = layoutSheet(
      [n('ps5', ['HDMI']), n('split', ['IN', 'OUT1', 'OUT2']), n('atv', ['HDMI']), n('matrix', ['in1', 'OUT1']), n('wiiu', ['AV']), n('conv', ['AV', 'HDMI']), n('tv', ['HDMI 1', 'HDMI 4'])],
      [
        { id: '1', from: 'ps5', fromPort: 'HDMI', to: 'split', toPort: 'IN', medium: 'hdmi' },
        { id: '2', from: 'split', fromPort: 'OUT1', to: 'tv', toPort: 'HDMI 1', medium: 'hdmi' },
        { id: '3', from: 'wiiu', fromPort: 'AV', to: 'conv', toPort: 'AV', medium: 'other' },
        { id: '4', from: 'conv', fromPort: 'HDMI', to: 'matrix', toPort: 'in1', medium: 'hdmi' },
        { id: '5', from: 'atv', fromPort: 'HDMI', to: 'matrix', toPort: 'in1', medium: 'hdmi' },
        { id: '6', from: 'matrix', fromPort: 'OUT1', to: 'tv', toPort: 'HDMI 4', medium: 'hdmi' },
      ],
    )
    const x = (id: string) => s.nodes.find((p) => p.id === id)!.x
    expect(x('split')).toBe(x('matrix'))
    expect(x('atv')).toBe(x('conv'))
    expect(x('ps5')).toBe(x('atv'))
    expect(x('wiiu')).toBeLessThan(x('conv'))
    for (const e of s.edges) expect(x(e.to)).toBeGreaterThan(x(e.from))
  })
  it('survives a cycle', () => {
    const s = layoutSheet([n('a'), n('b')], [
      { id: '1', from: 'a', to: 'b', medium: 'ethernet' },
      { id: '2', from: 'b', to: 'a', medium: 'ethernet' },
    ])
    expect(s.nodes).toHaveLength(2)
  })
})

describe('import', () => {
  it('orders places parent first and rejects a loop', () => {
    const out = sortParentsFirst([{ key: 'c', parent: 'b' }, { key: 'b', parent: 'a' }, { key: 'a' }])
    expect(out.map((p) => p.key)).toEqual(['a', 'b', 'c'])
    expect(() => sortParentsFirst([{ key: 'a', parent: 'b' }, { key: 'b', parent: 'a' }])).toThrow()
  })
  it('rejects unknown fields and bad values', () => {
    expect(() => bundleSchema.parse({ items: [{ key: 'item:x', name: 'X', kind: 'device', colour: 'red' }] })).toThrow()
    expect(() => bundleSchema.parse({ items: [{ key: 'item:x', name: 'X', kind: 'gadget' }] })).toThrow()
    expect(() => bundleSchema.parse({ items: [{ key: 'Item X', name: 'X', kind: 'device' }] })).toThrow()
    expect(bundleSchema.parse({ items: [{ key: 'item:x', name: 'X', kind: 'device' }] }).items).toHaveLength(1)
  })
})

describe('locale', () => {
  it('prefers the cookie, then the browser, then Czech', () => {
    expect(pickLocale('en', 'cs-CZ')).toBe('en')
    expect(pickLocale(undefined, 'en-GB,en;q=0.9')).toBe('en')
    expect(pickLocale(undefined, 'de-DE')).toBe('cs')
  })
})

describe('floor plan', () => {
  it('draws no wall between rooms that are open to each other', () => {
    const { walls, open } = wallPaths([
      { id: 'a', rects: [[0, 0, 1, 1]], openTo: 'b' },
      { id: 'b', rects: [[1, 0, 1, 1]] },
    ])
    expect(open).toContain('M1 0v1')
    expect(walls).not.toContain('M1 0v1')
  })
})
