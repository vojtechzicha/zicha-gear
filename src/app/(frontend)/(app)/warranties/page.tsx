import { requireViewer } from '@/lib/auth/guard'
import { getLocale, getTranslations } from 'next-intl/server'
import { itemsWhere } from '@/lib/gear/queries'
import { Tag } from '@/components/gear/Tag'
import { daysLeft, warrantyState } from '@/lib/gear/warranty'
import { fmtDate } from '@/lib/gear/format'
import type { AppLocale } from '@/i18n/config'

export default async function Warranties() {
  await requireViewer()
  const [t, locale] = await Promise.all([getTranslations(), getLocale() as Promise<AppLocale>])
  const items = (await itemsWhere({ 'warranty.until': { exists: true } }, 1000)).sort((a, b) => +new Date(a.warranty!.until!) - +new Date(b.warranty!.until!))
  const active = items.filter((i) => warrantyState(i.warranty?.until) !== 'expired')
  const expired = items.filter((i) => warrantyState(i.warranty?.until) === 'expired').reverse()
  const list = (l: typeof items) => (
    <div className="panel rows">
      {l.map((i) => {
        const s = warrantyState(i.warranty?.until)
        return (
          <a key={i.id} className="row" href={`/items/${i.id}`}>
            <span><span style={{ fontWeight: 600 }}>{i.name}</span> {i.tag && <Tag sm>{i.tag}</Tag>}</span>
            <span className={s === 'expired' ? 'status bad' : s === 'ending' ? 'status warn' : 'mut'}>
              {fmtDate(i.warranty?.until, locale)}{s !== 'expired' && `, ${t('warranty.daysLeft', { n: daysLeft(i.warranty!.until!) })}`}
            </span>
          </a>
        )
      })}
    </div>
  )
  return (
    <>
      <h1 className="np h1" style={{ margin: '0 0 18px' }}>{t('nav.warranties')}</h1>
      {items.length === 0 && <p style={{ maxWidth: '65ch' }}>{t('warranty.empty')}</p>}
      {active.length > 0 && <section><h2 className="h2">{t('warranty.active')}</h2>{list(active)}</section>}
      {expired.length > 0 && <section><h2 className="h2">{t('warranty.expired')}</h2>{list(expired)}</section>}
    </>
  )
}
