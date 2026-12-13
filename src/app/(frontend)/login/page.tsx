import { getTranslations } from 'next-intl/server'

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const t = await getTranslations()
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div className="panel" style={{ padding: 28, maxWidth: 380, width: '100%' }}>
        <p className="np" style={{ fontSize: 30, margin: '0 0 6px' }}>zicha <span className="tape" style={{ fontSize: 24 }}>gear</span></p>
        <p className="mut" style={{ margin: '0 0 22px' }}>{t('login.tagline')}</p>
        {error && <p className="status bad" role="alert">{t(`login.errors.${error === 'unauthorized' ? 'unauthorized' : 'failed'}`)}</p>}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- API route */}
        <a className="btn" href="/api/auth/login">{t('login.button')}</a>
      </div>
    </main>
  )
}
