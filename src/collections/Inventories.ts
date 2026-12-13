import type { CollectionConfig } from 'payload'
import { fullAccess } from './access'
import { INVENTORY_RESULTS } from './labels'

export const Inventories: CollectionConfig = {
  slug: 'inventories',
  labels: { singular: { en: 'Inventura', cs: 'Inventura' }, plural: { en: 'Inventuras', cs: 'Inventury' } },
  access: fullAccess,
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'place', 'startedAt', 'finishedAt'] },
  fields: [
    { name: 'title', type: 'text', required: true, label: { en: 'Title', cs: 'Název' } },
    { name: 'place', type: 'relationship', relationTo: 'places', required: true, label: { en: 'Place', cs: 'Místo' } },
    { type: 'row', fields: [
      { name: 'startedAt', type: 'date', required: true, label: { en: 'Started', cs: 'Začátek' } },
      { name: 'finishedAt', type: 'date', label: { en: 'Finished', cs: 'Konec' } },
    ] },
    {
      name: 'entries',
      type: 'array',
      label: { en: 'Checked items', cs: 'Zkontrolované věci' },
      fields: [
        { type: 'row', fields: [
          { name: 'item', type: 'relationship', relationTo: 'items', required: true },
          { name: 'result', type: 'select', required: true, options: INVENTORY_RESULTS },
          { name: 'note', type: 'text' },
        ] },
      ],
    },
  ],
}
