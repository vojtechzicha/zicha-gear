import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { fullAccess } from './access'
import { CATEGORIES, ITEM_KINDS, ITEM_STATUSES, NETWORKS, PORT_TYPES, SOURCES } from './labels'
import { warrantyEnd } from '../lib/gear/warranty'

const relId = (v: unknown): string | null =>
  v == null ? null : typeof v === 'object' ? String((v as { id: string }).id) : String(v)

// Asset tag: ZG-0001, ZG-0002, … assigned once on create and never reused.
const assignTag: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || data.tagNumber) return data
  const last = await req.payload.find({ collection: 'items', sort: '-tagNumber', limit: 1, depth: 0, req })
  const n = ((last.docs[0]?.tagNumber as number | undefined) ?? 0) + 1
  return { ...data, tagNumber: n, tag: `ZG-${String(n).padStart(4, '0')}` }
}

// Every change of place is appended to the move history, so an inventura can tell "moved" from "missing".
const recordMove: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, context }) => {
  if (operation !== 'update' || !('place' in data)) return data
  const from = relId(originalDoc?.place)
  const to = relId(data.place)
  if (from === to) return data
  const moves = Array.isArray(data.moves) ? data.moves : (originalDoc?.moves ?? [])
  return {
    ...data,
    placeGuessed: 'placeGuessed' in data ? data.placeGuessed : false,
    moves: [...moves, { at: new Date().toISOString(), from, to, note: (context?.moveNote as string) ?? undefined }],
  }
}

// Warranty end = purchase date + months, unless typed in by hand.
const computeWarranty: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const w = { ...(originalDoc?.warranty ?? {}), ...(data.warranty ?? {}) }
  if (!w.months || w.untilManual) return data
  const purchaseId = relId('purchase' in data ? data.purchase : originalDoc?.purchase)
  let start: string | null = w.startDate ?? null
  if (!start && purchaseId) {
    const p = await req.payload.findByID({ collection: 'purchases', id: purchaseId, depth: 0, req }).catch(() => null)
    start = (p?.date as string | undefined) ?? null
  }
  const until = warrantyEnd(start, w.months)
  return until ? { ...data, warranty: { ...w, until } } : data
}

export const Items: CollectionConfig = {
  slug: 'items',
  labels: { singular: { en: 'Item', cs: 'Věc' }, plural: { en: 'Items', cs: 'Věci' } },
  access: fullAccess,
  admin: { useAsTitle: 'name', defaultColumns: ['tag', 'name', 'kind', 'status', 'place'], listSearchableFields: ['name', 'model', 'serial', 'tag', 'brand'] },
  hooks: { beforeChange: [assignTag, recordMove, computeWarranty] },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, label: { en: 'Name', cs: 'Název' }, admin: { width: '60%' } },
        { name: 'tag', type: 'text', unique: true, index: true, label: { en: 'Asset tag', cs: 'Inventární číslo' }, admin: { readOnly: true, width: '20%' } },
        { name: 'tagNumber', type: 'number', index: true, admin: { hidden: true } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'kind', type: 'select', required: true, options: ITEM_KINDS, defaultValue: 'device', label: { en: 'Kind', cs: 'Druh' } },
        { name: 'category', type: 'select', options: CATEGORIES, label: { en: 'Category', cs: 'Kategorie' } },
        { name: 'status', type: 'select', required: true, options: ITEM_STATUSES, defaultValue: 'in_use', label: { en: 'Status', cs: 'Stav' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'brand', type: 'text', label: { en: 'Brand', cs: 'Výrobce' } },
        { name: 'model', type: 'text', label: { en: 'Model', cs: 'Model' } },
        { name: 'serial', type: 'text', index: true, label: { en: 'Serial number', cs: 'Sériové číslo' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'place', type: 'relationship', relationTo: 'places', index: true, label: { en: 'Place', cs: 'Místo' } },
        { name: 'quantity', type: 'number', defaultValue: 1, min: 0, label: { en: 'Quantity', cs: 'Počet' } },
      ],
    },
    {
      name: 'placeGuessed',
      type: 'checkbox',
      defaultValue: false,
      label: { en: 'Place not confirmed yet (check at the next inventura)', cs: 'Místo zatím nepotvrzené (ověřit při inventuře)' },
    },
    { name: 'spec', type: 'text', label: { en: 'Spec', cs: 'Parametry' }, admin: { description: { en: 'For cables and accessories, e.g. "HDMI 2.1, 48 Gbps, 2 m"', cs: 'U kabelů a příslušenství, např. „HDMI 2.1, 48 Gbps, 2 m“' } } },
    {
      name: 'ports',
      type: 'array',
      label: { en: 'Ports', cs: 'Porty' },
      admin: { initCollapsed: true },
      fields: [
        { type: 'row', fields: [
          { name: 'name', type: 'text', required: true, label: { en: 'Port', cs: 'Port' } },
          { name: 'type', type: 'select', options: PORT_TYPES, label: { en: 'Type', cs: 'Typ' } },
          { name: 'note', type: 'text', label: { en: 'Note', cs: 'Poznámka' } },
        ] },
      ],
    },
    {
      name: 'network',
      type: 'group',
      label: { en: 'Network', cs: 'Síť' },
      admin: { condition: (d) => d.kind === 'device' },
      fields: [
        { type: 'row', fields: [
          { name: 'mac', type: 'text', label: 'MAC' },
          { name: 'ip', type: 'text', label: 'IP' },
          { name: 'network', type: 'select', options: NETWORKS, label: { en: 'Network', cs: 'Síť' } },
          { name: 'clientName', type: 'text', label: { en: 'UniFi name', cs: 'Název v UniFi' } },
        ] },
      ],
    },
    { name: 'purchase', type: 'relationship', relationTo: 'purchases', label: { en: 'Purchase', cs: 'Nákup' } },
    { name: 'price', type: 'number', label: { en: 'Price of this item', cs: 'Cena této věci' } },
    {
      name: 'warranty',
      type: 'group',
      label: { en: 'Warranty', cs: 'Záruka' },
      fields: [
        { type: 'row', fields: [
          { name: 'months', type: 'number', label: { en: 'Months', cs: 'Měsíců' } },
          { name: 'startDate', type: 'date', label: { en: 'Starts (if not the purchase date)', cs: 'Začátek (pokud ne datum nákupu)' }, admin: { date: { pickerAppearance: 'dayOnly' } } },
          { name: 'until', type: 'date', label: { en: 'Ends', cs: 'Konec' }, admin: { date: { pickerAppearance: 'dayOnly' } } },
          { name: 'untilManual', type: 'checkbox', label: { en: 'End typed in by hand', cs: 'Konec zadán ručně' } },
        ] },
        { name: 'notes', type: 'text', label: { en: 'Notes', cs: 'Poznámky' } },
      ],
    },
    { name: 'documents', type: 'relationship', relationTo: 'documents', hasMany: true, label: { en: 'Documents', cs: 'Dokumenty' } },
    { name: 'photo', type: 'relationship', relationTo: 'documents', label: { en: 'Photo', cs: 'Fotka' } },
    { name: 'notes', type: 'textarea', label: { en: 'Notes', cs: 'Poznámky' } },
    {
      name: 'moves',
      type: 'array',
      label: { en: 'Move history', cs: 'Historie přesunů' },
      admin: { readOnly: true, initCollapsed: true },
      fields: [
        { name: 'at', type: 'date' },
        { name: 'from', type: 'text' },
        { name: 'to', type: 'text' },
        { name: 'note', type: 'text' },
      ],
    },
    { name: 'source', type: 'select', options: SOURCES, defaultValue: 'manual', label: { en: 'Source', cs: 'Zdroj' }, admin: { position: 'sidebar' } },
    { name: 'key', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'Import key' } },
  ],
}
