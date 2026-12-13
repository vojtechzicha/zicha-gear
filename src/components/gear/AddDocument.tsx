'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

const CHUNK = 320 * 1024 * 10 // Graph wants multiples of 320 KiB

export function AddDocument({ itemId, purchaseId, kinds }: { itemId: string; purchaseId?: string; kinds: { value: string; label: string }[] }) {
  const t = useTranslations('docs')
  const router = useRouter()
  const [kind, setKind] = useState(purchaseId ? 'invoice' : 'manual')
  const [state, setState] = useState<{ busy: boolean; msg?: string; bad?: boolean }>({ busy: false })

  async function upload(file: File) {
    setState({ busy: true, msg: t('uploading', { pct: 0 }) })
    try {
      const s = await fetch('/api/files/session', { method: 'POST', body: JSON.stringify({ fileName: file.name, kind }) })
      const sj = await s.json()
      if (!s.ok) throw new Error(sj.error === 'no_onedrive' ? t('needSignIn') : t('failed'))
      let done: { id?: string } = {}
      for (let start = 0; start < file.size; start += CHUNK) {
        const end = Math.min(start + CHUNK, file.size)
        const r = await fetch(sj.uploadUrl, { method: 'PUT', headers: { 'Content-Range': `bytes ${start}-${end - 1}/${file.size}` }, body: file.slice(start, end) })
        if (!r.ok && r.status !== 202) throw new Error(t('failed'))
        if (r.status === 200 || r.status === 201) done = await r.json()
        setState({ busy: true, msg: t('uploading', { pct: Math.round((end / file.size) * 100) }) })
      }
      if (!done.id) throw new Error(t('failed'))
      const c = await fetch('/api/files/complete', {
        method: 'POST',
        body: JSON.stringify({ driveItemId: done.id, title: file.name.replace(/\.[^.]+$/, ''), kind, itemId, purchaseId }),
      })
      if (!c.ok) throw new Error(t('failed'))
      setState({ busy: false, msg: t('added') })
      router.refresh()
    } catch (e) {
      setState({ busy: false, msg: e instanceof Error ? e.message : t('failed'), bad: true })
    }
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 14 }}>
      <select aria-label={t('kind')} value={kind} onChange={(e) => setKind(e.target.value)} className="search" style={{ width: 'auto', marginTop: 0 }} disabled={state.busy}>
        {kinds.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
      </select>
      <label className="btn" style={{ cursor: state.busy ? 'progress' : 'pointer' }}>
        {t('add')}
        <input type="file" hidden disabled={state.busy} accept="application/pdf,image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      {state.msg && <span role="status" className={state.bad ? 'status bad' : 'status'}>{state.msg}</span>}
    </div>
  )
}
