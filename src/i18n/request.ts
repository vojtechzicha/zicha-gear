import { cookies, headers } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'
import { LOCALE_COOKIE, pickLocale } from './config'

export default getRequestConfig(async () => {
  const [c, h] = await Promise.all([cookies(), headers()])
  const locale = pickLocale(c.get(LOCALE_COOKIE)?.value, h.get('accept-language'))
  return { locale, messages: (await import(`../../messages/${locale}.json`)).default }
})
