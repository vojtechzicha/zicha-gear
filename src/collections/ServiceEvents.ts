import type { CollectionConfig } from 'payload'
import { fullAccess } from './access'
import { SERVICE_KINDS } from './labels'

export const ServiceEvents: CollectionConfig = {
  slug: 'service-events',
  labels: { singular: { en: 'Service record', cs: 'Servisní záznam' }, plural: { en: 'Service records', cs: 'Servis' } },
  access: fullAccess,
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'item', 'kind', 'date'] },
  fields: [
    { name: 'item', type: 'relationship', relationTo: 'items', required: true, index: true, label: { en: 'Item', cs: 'Věc' } },
    { type: 'row', fields: [
      { name: 'kind', type: 'select', required: true, options: SERVICE_KINDS, label: { en: 'Kind', cs: 'Druh' } },
      { name: 'date', type: 'date', required: true, label: { en: 'Date', cs: 'Datum' }, admin: { date: { pickerAppearance: 'dayOnly' } } },
      { name: 'cost', type: 'number', label: { en: 'Cost', cs: 'Cena' } },
    ] },
    { name: 'title', type: 'text', required: true, label: { en: 'What happened', cs: 'Co se stalo' } },
    { name: 'notes', type: 'textarea', label: { en: 'Notes', cs: 'Poznámky' } },
    { name: 'documents', type: 'relationship', relationTo: 'documents', hasMany: true, label: { en: 'Documents', cs: 'Dokumenty' } },
    { name: 'key', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'Import key' } },
  ],
}
