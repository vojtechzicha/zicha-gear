export const LOCALES = ['cs', 'en'] as const
export type AppLocale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: AppLocale = 'cs'
export const LOCALE_COOKIE = 'NEXT_LOCALE'

export function isAppLocale(v: unknown): v is AppLocale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v)
}

/** Cookie wins; otherwise the first supported language in Accept-Language; otherwise Czech. */
export function pickLocale(cookie: string | undefined, acceptLanguage: string | null): AppLocale {
  if (isAppLocale(cookie)) return cookie
  for (const part of (acceptLanguage ?? '').split(',')) {
    const tag = part.split(';')[0].trim().toLowerCase().slice(0, 2)
    if (isAppLocale(tag)) return tag
  }
  return DEFAULT_LOCALE
}
