// Admin sign-in goes through the same Microsoft sign-in as the app.
export default function AdminLogin() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh', gap: 16 }}>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- API route */}
      <a href="/api/auth/login?returnTo=/admin" style={{ padding: '12px 20px', border: '1px solid currentColor', borderRadius: 6 }}>
        Sign in with Microsoft / Přihlásit se účtem Microsoft
      </a>
    </div>
  )
}
