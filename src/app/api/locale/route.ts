import { NextResponse } from 'next/server'
import { LOCALE_COOKIE, isAppLocale } from '@/i18n/config'

export async function POST(request: Request) {
  const form = await request.formData()
  const locale = form.get('locale')
  const back = String(form.get('back') || '/')
  const res = NextResponse.redirect(new URL(back.startsWith('/') && !back.startsWith('//') && !back.includes('\\') ? back : '/', request.url), 303)
  if (isAppLocale(locale)) res.cookies.set(LOCALE_COOKIE, locale, { path: '/', maxAge: 365 * 86400, sameSite: 'lax' })
  return res
}
