import type { CollectionConfig } from 'payload'
import { fullAccess } from './access'
import { MEDIA } from './labels'

export const Connections: CollectionConfig = {
  slug: 'connections',
  labels: { singular: { en: 'Connection', cs: 'Propojení' }, plural: { en: 'Connections', cs: 'Propojení' } },
  access: fullAccess,
  admin: { useAsTitle: 'label', defaultColumns: ['label', 'from', 'fromPort', 'to', 'toPort', 'medium'] },
  fields: [
    { type: 'row', fields: [
      { name: 'from', type: 'relationship', relationTo: 'items', required: true, index: true, label: { en: 'From', cs: 'Z' } },
      { name: 'fromPort', type: 'text', label: { en: 'Port', cs: 'Port' } },
    ] },
    { type: 'row', fields: [
      { name: 'to', type: 'relationship', relationTo: 'items', required: true, index: true, label: { en: 'To', cs: 'Do' } },
      { name: 'toPort', type: 'text', label: { en: 'Port', cs: 'Port' } },
    ] },
    { type: 'row', fields: [
      { name: 'medium', type: 'select', required: true, options: MEDIA, label: { en: 'Medium', cs: 'Médium' } },
      { name: 'label', type: 'text', label: { en: 'Cable label', cs: 'Štítek kabelu' } },
      { name: 'spec', type: 'text', label: { en: 'Cable spec', cs: 'Parametry kabelu' } },
    ] },
    { name: 'cable', type: 'relationship', relationTo: 'items', label: { en: 'Cable (if tracked as an item)', cs: 'Kabel (pokud je evidován jako věc)' } },
    { name: 'notes', type: 'textarea', label: { en: 'Notes', cs: 'Poznámky' } },
    { name: 'key', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'Import key' } },
  ],
}
