import type { CollectionConfig } from 'payload'
import { fullAccess } from './access'
import { PLACE_KINDS } from './labels'

export const Places: CollectionConfig = {
  slug: 'places',
  labels: { singular: { en: 'Place', cs: 'Místo' }, plural: { en: 'Places', cs: 'Místa' } },
  access: fullAccess,
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'kind', 'parent', 'code'] },
  fields: [
    { name: 'name', type: 'text', required: true, label: { en: 'Name', cs: 'Název' } },
    { name: 'kind', type: 'select', required: true, options: PLACE_KINDS, defaultValue: 'spot', label: { en: 'Kind', cs: 'Druh' } },
    { name: 'parent', type: 'relationship', relationTo: 'places', label: { en: 'Inside', cs: 'Uvnitř' } },
    {
      name: 'code',
      type: 'text',
      unique: true,
      index: true,
      label: { en: 'Label code', cs: 'Kód štítku' },
      admin: { description: { en: 'Short code printed on the place label, e.g. OBY-SKRIN', cs: 'Krátký kód na štítku, např. OBY-SKRIN' } },
    },
    { name: 'description', type: 'textarea', label: { en: 'Where exactly', cs: 'Kde přesně' } },
    {
      name: 'plan',
      type: 'json',
      label: { en: 'Floor plan', cs: 'Půdorys' },
      admin: { description: { en: 'Rooms: {"rects":[[x,y,w,h]],"label":[x,y]}; home: {"viewBox":[x,y,w,h]}', cs: 'Místnost: {"rects":[[x,y,w,h]],"label":[x,y]}' } },
    },
    { name: 'order', type: 'number', defaultValue: 0, label: { en: 'Order', cs: 'Pořadí' } },
    { name: 'lastCheckedAt', type: 'date', label: { en: 'Last inventura', cs: 'Poslední inventura' }, admin: { readOnly: true } },
    { name: 'key', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'Import key' } },
  ],
}
