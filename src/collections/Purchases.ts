import type { CollectionConfig } from 'payload'
import { fullAccess } from './access'
import { SOURCES } from './labels'

export const Purchases: CollectionConfig = {
  slug: 'purchases',
  labels: { singular: { en: 'Purchase', cs: 'Nákup' }, plural: { en: 'Purchases', cs: 'Nákupy' } },
  access: fullAccess,
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'shop', 'date', 'total'] },
  fields: [
    { name: 'title', type: 'text', required: true, label: { en: 'What', cs: 'Co' } },
    { name: 'shop', type: 'text', label: { en: 'Shop', cs: 'Obchod' } },
    { name: 'orderNumber', type: 'text', index: true, label: { en: 'Order number', cs: 'Číslo objednávky' } },
    { name: 'date', type: 'date', label: { en: 'Date', cs: 'Datum' }, admin: { date: { pickerAppearance: 'dayOnly' } } },
    { name: 'total', type: 'number', label: { en: 'Total incl. VAT', cs: 'Celkem s DPH' } },
    { name: 'totalExVat', type: 'number', label: { en: 'Total excl. VAT', cs: 'Celkem bez DPH' } },
    { name: 'currency', type: 'text', defaultValue: 'CZK', label: { en: 'Currency', cs: 'Měna' } },
    { name: 'business', type: 'checkbox', defaultValue: false, label: { en: 'Business purchase', cs: 'Firemní nákup' } },
    { name: 'invoice', type: 'relationship', relationTo: 'documents', label: { en: 'Invoice', cs: 'Faktura' } },
    { name: 'source', type: 'select', options: SOURCES, defaultValue: 'manual', label: { en: 'Source', cs: 'Zdroj' } },
    { name: 'notes', type: 'textarea', label: { en: 'Notes', cs: 'Poznámky' } },
    { name: 'key', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'Import key' } },
  ],
}
