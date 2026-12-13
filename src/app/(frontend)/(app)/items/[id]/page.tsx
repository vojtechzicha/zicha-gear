import { requireViewer } from '@/lib/auth/guard'
import { Fragment } from 'react'
import { notFound } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { breadcrumb, connectionsFor, getItem, placeTree, relId, serviceFor } from '@/lib/gear/queries'
import { Tag } from '@/components/gear/Tag'
import { AddDocument } from '@/components/gear/AddDocument'
import { CATEGORIES, DOC_KINDS, ITEM_KINDS, ITEM_STATUSES, MEDIA, NETWORKS, SERVICE_KINDS } from '@/collections/labels'
import { fmtDate, fmtMoney, lbl } from '@/lib/gear/format'
import { daysLeft, warrantyState } from '@/lib/gear/warranty'
import type { AppLocale } from '@/i18n/config'
import type { Document, Item, Purchase } from '@/payload-types'

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  await requireViewer()
  const { id } = await params
  const [t, locale, tree, item] = await Promise.all([getTranslations(), getLocale() as Promise<AppLocale>, placeTree(), getItem(id)])
  if (!item) notFound()
  const [conns, service] = await Promise.all([connectionsFor([item.id]), serviceFor(item.id)])
  const crumbs = breadcrumb(tree.byId, relId(item.place))
  const purchase = item.purchase && typeof item.purchase === 'object' ? (item.purchase as Purchase) : null
  const docs = [...(purchase?.invoice && typeof purchase.invoice === 'object' ? [purchase.invoice as Document] : []), ...((item.documents ?? []).filter((d) => typeof d === 'object') as Document[])]
  const w = item.warranty
  const ws = warrantyState(w?.until)
  const net = item.network
  const facts: [string, React.ReactNode][] = [
    [t('item.kind'), `${lbl(ITEM_KINDS, item.kind, locale)}${item.category ? `, ${lbl(CATEGORIES, item.category, locale)}` : ''}`],
    [t('item.status'), lbl(ITEM_STATUSES, item.status, locale)],
    ...(item.brand || item.model ? [[t('item.model'), [item.brand, item.model].filter(Boolean).join(' ')] as [string, string]] : []),
    ...(item.serial ? [[t('item.serial'), <span key="s" className="num">{item.serial}</span>] as [string, React.ReactNode]] : []),
    ...((item.quantity ?? 1) !== 1 ? [[t('item.quantity'), String(item.quantity)] as [string, string]] : []),
    ...(item.spec ? [[t('item.spec'), item.spec] as [string, string]] : []),
    ...(net?.ip || net?.mac || net?.network ? [[t('item.network'), [lbl(NETWORKS, net.network, locale), net.ip, net.mac].filter(Boolean).join(', ')] as [string, string]] : []),
  ]

  return (
    <>
      <nav aria-label={t('place.breadcrumb')} className="mut" style={{ fontSize: 14, marginBottom: 6 }}>
        {crumbs.length ? crumbs.map((c, i) => <span key={c.id}>{i > 0 && ' / '}<a href={`/places/${c.id}`}>{c.name}</a></span>) : t('item.noPlace')}
        {item.placeGuessed && <span className="status warn">{' '}{t('item.placeGuessed')}</span>}
      </nav>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '6px 14px' }}>
        <h1 className="np h1" style={{ margin: 0 }}>{item.name}</h1>
        {item.tag && <Tag>{item.tag}</Tag>}
        <a className="mut" style={{ fontSize: 14 }} href={`/admin/collections/items/${item.id}`}>{t('common.edit')}</a>
      </div>

      <div className="grid2" style={{ marginTop: 20 }}>
        <section className="panel" style={{ padding: 16 }}>
          <dl className="facts" style={{ margin: 0 }}>
            {facts.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}
          </dl>
          {item.notes && <p style={{ margin: '14px 0 0', whiteSpace: 'pre-line' }}>{item.notes}</p>}
        </section>

        <section className="panel" style={{ padding: 16, marginTop: 0 }}>
          <h2 className="h2">{t('item.paperwork')}</h2>
          {purchase ? (
            <dl className="facts" style={{ margin: 0 }}>
              <dt>{t('item.bought')}</dt><dd>{[fmtDate(purchase.date, locale), purchase.shop].filter(Boolean).join(', ')}</dd>
              {purchase.orderNumber && <><dt>{t('item.order')}</dt><dd className="num">{purchase.orderNumber}</dd></>}
              {(item.price ?? purchase.total) != null && <><dt>{t('item.price')}</dt><dd>{fmtMoney(item.price ?? purchase.total, purchase.currency, locale)}{purchase.business ? `, ${t('item.business')}` : ''}</dd></>}
            </dl>
          ) : <p className="status warn" style={{ margin: 0 }}>{t('item.noPurchase')}</p>}
          <div style={{ marginTop: 14 }}>
            {w?.until ? (
              <p style={{ margin: 0 }} className={ws === 'expired' ? 'status bad' : ws === 'ending' ? 'status warn' : ''}>
                {ws === 'expired' ? t('item.warrantyEnded', { date: fmtDate(w.until, locale) }) : t('item.warrantyUntil', { date: fmtDate(w.until, locale), days: daysLeft(w.until) })}
              </p>
            ) : <p className="mut" style={{ margin: 0 }}>{t('item.noWarranty')}</p>}
          </div>
          {docs.length > 0 && (
            <ul style={{ margin: '14px 0 0', paddingLeft: 18 }}>
              {docs.map((d) => (
                <li key={d.id}>
                  <a href={d.onedrive?.webUrl || d.url || `/admin/collections/documents/${d.id}`} target="_blank" rel="noreferrer">{d.title}</a>{' '}
                  <span className="mut">{lbl(DOC_KINDS, d.kind, locale)}</span>
                </li>
              ))}
            </ul>
          )}
          <AddDocument itemId={item.id} purchaseId={purchase?.id} kinds={DOC_KINDS.map((k) => ({ value: k.value, label: k.label[locale] }))} />
        </section>
      </div>

      <section>
        <h2 className="h2">{t('item.connections', { n: conns.length })}</h2>
        {conns.length ? (
          <div className="panel rows">
            {conns.map((c) => {
              const mineIsFrom = relId(c.from) === item.id
              const other = (mineIsFrom ? c.to : c.from) as Item
              const myPort = mineIsFrom ? c.fromPort : c.toPort
              const otherPort = mineIsFrom ? c.toPort : c.fromPort
              return (
                <a key={c.id} className="row" href={`/items/${other.id}`}>
                  <span>
                    <span className="dot" style={{ background: `var(--m-${c.medium})` }} />
                    <span className="mut">{myPort || '—'}</span> {mineIsFrom ? '→' : '←'} <span style={{ fontWeight: 600 }}>{other.name}</span>
                    {otherPort && <span className="mut"> {otherPort}</span>}
                    <span className="mut" style={{ display: 'block', fontSize: 14 }}>{[lbl(MEDIA, c.medium, locale), c.spec, c.notes].filter(Boolean).join(' – ')}</span>
                  </span>
                  {c.label ? <Tag sm>{c.label}</Tag> : <span />}
                </a>
              )
            })}
          </div>
        ) : <p className="mut">{t('item.noConnections')}</p>}
      </section>

      <section>
        <h2 className="h2">{t('item.history')}</h2>
        <div className="panel rows">
          {service.map((s) => (
            <div key={s.id} className="row">
              <span><span style={{ fontWeight: 600 }}>{s.title}</span> <span className="mut">{lbl(SERVICE_KINDS, s.kind, locale)}</span></span>
              <span className="mut">{fmtDate(s.date, locale)}</span>
            </div>
          ))}
          {(item.moves ?? []).slice().reverse().map((m, i) => (
            <div key={`m${i}`} className="row">
              <span>{t('item.moved', { from: tree.byId.get(m.from ?? '')?.name ?? '—', to: tree.byId.get(m.to ?? '')?.name ?? '—' })}</span>
              <span className="mut">{fmtDate(m.at, locale)}</span>
            </div>
          ))}
          <div className="row"><span className="mut">{t('item.recorded')}</span><span className="mut">{fmtDate(item.createdAt, locale)}</span></div>
        </div>
      </section>
    </>
  )
}
