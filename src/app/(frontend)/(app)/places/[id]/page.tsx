import { requireViewer } from '@/lib/auth/guard'
import { notFound } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { breadcrumb, connectionsFor, itemsIn, placeTree, subtreeIds } from '@/lib/gear/queries'
import { sheetFor } from '@/lib/gear/sheet'
import { ItemRow } from '@/components/gear/ItemRow'
import { Tag } from '@/components/gear/Tag'
import { WiringSheet } from '@/components/gear/WiringSheet'
import { MEDIA, PLACE_KINDS } from '@/collections/labels'
import { lbl } from '@/lib/gear/format'
import type { AppLocale } from '@/i18n/config'

export default async function PlacePage({ params }: { params: Promise<{ id: string }> }) {
  await requireViewer()
  const { id } = await params
  const [t, locale, tree] = await Promise.all([getTranslations(), getLocale() as Promise<AppLocale>, placeTree()])
  const place = tree.byId.get(id)
  if (!place) notFound()
  const ids = subtreeIds(place)
  const items = await itemsIn(ids)
  const conns = await connectionsFor(items.map((i) => i.id))
  const sheets = (['av', 'net'] as const).map((f) => ({ f, sheet: sheetFor(items, conns, tree.byId, f) })).filter((x) => x.sheet)
  const crumbs = breadcrumb(tree.byId, id).slice(0, -1)
  const here = items.filter((i) => (typeof i.place === 'string' ? i.place : i.place?.id) === id)
  const below = items.filter((i) => !here.includes(i))
  const placeName = (i: (typeof items)[number]) => tree.byId.get(typeof i.place === 'string' ? i.place : (i.place?.id ?? ''))?.name
  const devices = (l: typeof items) => l.filter((i) => i.kind === 'device')
  const smalls = (l: typeof items) => l.filter((i) => i.kind !== 'device')

  return (
    <>
      <nav aria-label={t('place.breadcrumb')} className="mut" style={{ fontSize: 14, marginBottom: 6 }}>
        {crumbs.map((c) => <span key={c.id}><a href={`/places/${c.id}`}>{c.name}</a> / </span>)}
      </nav>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '6px 14px' }}>
        <h1 className="np h1" style={{ margin: 0 }}>{place.name}</h1>
        {place.code && <Tag>{place.code}</Tag>}
        <span className="mut">{lbl(PLACE_KINDS, place.kind, locale)}</span>
        <a className="mut" style={{ fontSize: 14 }} href={`/admin/collections/places/${place.id}`}>{t('common.edit')}</a>
      </div>
      {place.description && <p className="mut" style={{ maxWidth: '70ch' }}>{place.description}</p>}

      {place.children.length > 0 && (
        <section>
          <h2 className="h2">{t('place.inside')}</h2>
          <div className="panel rows">
            {place.children.map((c) => (
              <a key={c.id} className="row" href={`/places/${c.id}`}>
                <span style={{ fontWeight: 600 }}>{c.name} {c.code && <Tag sm>{c.code}</Tag>}</span>
                <span className="mut num">{t('count.items', { n: c.totalCount })}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {sheets.map(({ f, sheet }) => (
        <section key={f}>
          <h2 className="h2">{t(`place.wiring_${f}`)}</h2>
          <WiringSheet sheet={sheet!} mediaLabel={(m) => lbl(MEDIA, m, locale)} ariaLabel={t('place.wiringAria', { place: place.name })} />
        </section>
      ))}
      {sheets.length > 0 && <p className="mut" style={{ fontSize: 14, marginTop: 6 }}>{t('place.wiringHint')}</p>}

      <section>
        <h2 className="h2">{t('place.here', { n: here.length })}</h2>
        {here.length ? (
          <div className="panel rows">
            {devices(here).map((i) => <ItemRow key={i.id} item={i} />)}
            {smalls(here).map((i) => <ItemRow key={i.id} item={i} />)}
          </div>
        ) : <p className="mut">{t('place.empty')}</p>}
      </section>
      {below.length > 0 && (
        <section>
          <h2 className="h2">{t('place.below', { n: below.length })}</h2>
          <div className="panel rows">
            {[...devices(below), ...smalls(below)].map((i) => <ItemRow key={i.id} item={i} place={placeName(i)} />)}
          </div>
        </section>
      )}
    </>
  )
}
