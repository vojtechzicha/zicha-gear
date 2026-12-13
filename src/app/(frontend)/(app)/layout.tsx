import Link from 'next/link'
import { getLocale, getTranslations } from 'next-intl/server'
import { headers } from 'next/headers'
import { requireViewer } from '@/lib/auth/guard'
import { placeTree } from '@/lib/gear/queries'
import { PlaceTree } from '@/components/gear/PlaceTree'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer()
  const [t, locale, tree, h] = await Promise.all([getTranslations(), getLocale(), placeTree(), headers()])
  const path = h.get('x-pathname') ?? '/'
  const nav = [
    { href: '/', label: t('nav.overview') },
    { href: '/items', label: t('nav.items') },
    { href: '/warranties', label: t('nav.warranties') },
    { href: '/items?place=none', label: `${t('nav.unplaced')}${tree.unplaced ? ` (${tree.unplaced})` : ''}` },
  ]
  return (
    <div className="shell">
      <aside className="rail">
        <Link href="/" className="np" style={{ fontSize: 22, textDecoration: 'none', display: 'block', marginBottom: 14 }}>
          zicha <span className="tape" style={{ fontSize: 17 }}>gear</span>
        </Link>
        <form action="/items" role="search" style={{ marginBottom: 14 }}>
          <label className="mut" htmlFor="q" style={{ fontSize: 13 }}>{t('search.label')}</label>
          <input id="q" name="q" type="search" placeholder={t('search.placeholder')} className="search" />
        </form>
        <nav aria-label={t('nav.label')} className="nav">
          {nav.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
        </nav>
        <div className="tree-d">
          <p className="mut" style={{ fontSize: 14, margin: '6px 0' }}>{t('nav.places')}</p>
          <PlaceTree nodes={tree.roots} />
        </div>
        <details className="tree tree-m">
          <summary className="mut">{t('nav.places')}</summary>
          <PlaceTree nodes={tree.roots} />
        </details>
        <div className="railfoot">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Payload admin is a separate app */}
          <a href="/admin" className="mut">{t('nav.admin')}</a>
          <form action="/api/locale" method="post">
            <input type="hidden" name="back" value={path} />
            <button className="link" name="locale" value={locale === 'cs' ? 'en' : 'cs'}>{locale === 'cs' ? 'English' : 'Česky'}</button>
          </form>
          {viewer.accessToken !== null && (
            <form action="/api/auth/logout" method="post"><button className="link">{t('nav.signOut')}</button></form>
          )}
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  )
}
