import type { CollectionConfig } from 'payload'
import { fullAccess } from './access'
import { DOC_KINDS } from './labels'

export const Documents: CollectionConfig = {
  slug: 'documents',
  labels: { singular: { en: 'Document', cs: 'Dokument' }, plural: { en: 'Documents', cs: 'Dokumenty' } },
  access: fullAccess,
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'kind', 'date'] },
  fields: [
    { name: 'title', type: 'text', required: true, label: { en: 'Title', cs: 'Název' } },
    { name: 'kind', type: 'select', required: true, options: DOC_KINDS, defaultValue: 'invoice', label: { en: 'Kind', cs: 'Druh' } },
    { name: 'date', type: 'date', label: { en: 'Date', cs: 'Datum' }, admin: { date: { pickerAppearance: 'dayOnly' } } },
    {
      name: 'onedrive',
      type: 'group',
      label: { en: 'OneDrive file', cs: 'Soubor na OneDrive' },
      fields: [
        { name: 'itemId', type: 'text', index: true },
        { name: 'path', type: 'text' },
        { name: 'webUrl', type: 'text' },
        { name: 'mimeType', type: 'text' },
        { name: 'size', type: 'number' },
      ],
    },
    { name: 'url', type: 'text', label: { en: 'Link (if not in OneDrive)', cs: 'Odkaz (pokud není na OneDrive)' } },
    { name: 'notes', type: 'textarea', label: { en: 'Notes', cs: 'Poznámky' } },
    { name: 'key', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'Import key' } },
  ],
}
