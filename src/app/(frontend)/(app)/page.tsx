import { requireViewer } from '@/lib/auth/guard'
import Link from 'next/link'
import { getLocale, getTranslations } from 'next-intl/server'
import { counts, placeTree } from '@/lib/gear/queries'
import { FloorPlan } from '@/components/gear/FloorPlan'
import { Tag } from '@/components/gear/Tag'
import { daysLeft, warrantyState } from '@/lib/gear/warranty'
import { fmtDate } from '@/lib/gear/format'
import type { AppLocale } from '@/i18n/config'

export default async function Overview() {
  await requireViewer()
  const [t, locale, tree, c] = await Promise.all([getTranslations(), getLocale() as Promise<AppLocale>, placeTree(), counts()])
  const site = tree.roots.find((r) => r.kind === 'site')
  const rooms = site?.children.filter((ch) => ch.kind === 'room') ?? []
  const spots = site ? [...site.children.filter((ch) => ch.kind !== 'room'), ...rooms.flatMap((r) => r.children)] : []
  const soon = c.warranties.filter((i) => ['ending', 'expired'].includes(warrantyState(i.warranty?.until)) && daysLeft(i.warranty!.until!) > -90)
  return (
    <>
      <h1 className="np h1" style={{ margin: '0 0 4px' }}>{site?.name ?? t('overview.title')}</h1>
      <p className="mut" style={{ margin: '0 0 22px' }}>{t('overview.summary', { items: c.items, places: tree.byId.size })}</p>
      <div className="grid2">
        <section className="panel" style={{ padding: 14 }} aria-label={t('overview.plan')}>
          {site ? <FloorPlan site={site} rooms={rooms} countLabel={(n) => t('count.items', { n })} /> : <p>{t('overview.noPlan')}</p>}
          {spots.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {spots.map((s) => (
                <a key={s.id} href={`/places/${s.id}`} className="btn" style={{ minHeight: 40, fontWeight: 500 }}>
                  {s.name} {s.code && <Tag sm>{s.code}</Tag>} <span className="mut num">{s.totalCount}</span>
                </a>
              ))}
            </div>
          )}
        </section>
        <section style={{ marginTop: 0 }}>
          <h2 className="h2">{t('overview.attention')}</h2>
          <div className="panel rows">
            <a className="row" href="/warranties">
              <span>{t('overview.warrantiesEnding')}</span>
              <span className={soon.length ? 'status warn num' : 'mut num'}>{soon.length}</span>
            </a>
            {soon.slice(0, 5).map((i) => (
              <a key={i.id} className="row" href={`/items/${i.id}`}>
                <span>{i.name}</span>
                <span className={warrantyState(i.warranty?.until) === 'expired' ? 'status bad' : 'status warn'}>{fmtDate(i.warranty?.until, locale)}</span>
              </a>
            ))}
            <Link className="row" href="/items?place=none">
              <span>{t('overview.unplaced')}</span>
              <span className={tree.unplaced ? 'status warn num' : 'mut num'}>{tree.unplaced}</span>
            </Link>
            <Link className="row" href="/items?paper=none">
              <span>{t('overview.noPurchase')}</span>
              <span className={c.noPurchase ? 'status warn num' : 'mut num'}>{c.noPurchase}</span>
            </Link>
          </div>
          <p className="mut" style={{ fontSize: 14, marginTop: 10 }}>{t('overview.importHint')}</p>
        </section>
      </div>
    </>
  )
}
