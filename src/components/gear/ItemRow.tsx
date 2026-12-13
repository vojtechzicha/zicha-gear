import { getLocale, getTranslations } from 'next-intl/server'
import type { Item } from '@/payload-types'
import { ITEM_STATUSES } from '@/collections/labels'
import { lbl } from '@/lib/gear/format'
import type { AppLocale } from '@/i18n/config'
import { Tag } from './Tag'

export async function ItemRow({ item, place }: { item: Item; place?: string }) {
  const locale = (await getLocale()) as AppLocale
  const t = await getTranslations()
  const sub = [item.brand, item.model, item.spec].filter(Boolean).join(', ')
  const off = item.status && item.status !== 'in_use'
  return (
    <a className="row" href={`/items/${item.id}`}>
      <span>
        <span style={{ fontWeight: 600 }}>{item.name}</span>
        {(item.quantity ?? 1) > 1 && <span className="mut num"> × {item.quantity}</span>}
        {(sub || place) && <span className="mut" style={{ display: 'block', fontSize: 14 }}>{[sub, place].filter(Boolean).join(' – ')}</span>}
        {(off || item.placeGuessed) && <span className="status warn" style={{ display: 'block' }}>{[off && lbl(ITEM_STATUSES, item.status, locale), item.placeGuessed && t('item.placeGuessed')].filter(Boolean).join(', ')}</span>}
      </span>
      {item.tag ? <Tag sm>{item.tag}</Tag> : <span className="mut">{t('noTag')}</span>}
    </a>
  )
}
