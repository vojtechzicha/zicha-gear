import { requireViewer } from '@/lib/auth/guard'
import { getTranslations } from 'next-intl/server'
import { itemsWhere, placeTree, relId } from '@/lib/gear/queries'
import { ItemRow } from '@/components/gear/ItemRow'

export default async function ItemsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireViewer()
  const sp = await searchParams
  const [t, tree] = await Promise.all([getTranslations(), placeTree()])
  const and: Record<string, unknown>[] = [{ status: { not_in: ['sold', 'disposed'] } }]
  let title = t('items.all')
  if (sp.q) {
    const q = sp.q.trim()
    and.push({ or: ['name', 'brand', 'model', 'serial', 'tag', 'network.mac', 'network.ip', 'spec'].map((f) => ({ [f]: { like: q } })) })
    title = t('items.searchFor', { q })
  }
  if (sp.place === 'none') { and.push({ place: { exists: false } }); title = t('items.unplaced') }
  if (sp.paper === 'none') { and.push({ purchase: { exists: false } }, { kind: { equals: 'device' } }); title = t('items.noPurchase') }
  const items = await itemsWhere({ and }, 500)
  const placeName = (p: unknown) => tree.byId.get(relId(p) ?? '')?.name
  return (
    <>
      <h1 className="np h1" style={{ margin: '0 0 6px' }}>{title}</h1>
      <p className="mut" style={{ margin: '0 0 18px' }}>{t('count.items', { n: items.length })}</p>
      {items.length ? (
        <div className="panel rows">{items.map((i) => <ItemRow key={i.id} item={i} place={placeName(i.place)} />)}</div>
      ) : <p>{sp.q ? t('items.noMatch') : t('items.none')}</p>}
    </>
  )
}
