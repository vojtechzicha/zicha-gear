import type { AppLocale } from '@/i18n/config'

type Opt = { value: string; label: { en: string; cs: string } }
export const lbl = (opts: Opt[], v: string | null | undefined, locale: AppLocale) =>
  (v && opts.find((o) => o.value === v)?.label[locale]) || v || ''

export const fmtDate = (d: string | null | undefined, locale: AppLocale) =>
  d ? new Intl.DateTimeFormat(locale === 'cs' ? 'cs-CZ' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)) : ''

export const fmtMoney = (n: number | null | undefined, currency: string | null | undefined, locale: AppLocale) =>
  n == null ? '' : new Intl.NumberFormat(locale === 'cs' ? 'cs-CZ' : 'en-GB', { style: 'currency', currency: currency || 'CZK', maximumFractionDigits: 0 }).format(n)
