import 'server-only'

// OneDrive through Microsoft Graph, with the signed-in user's delegated token. Files live under ONEDRIVE_BASE_PATH.
const GRAPH = 'https://graph.microsoft.com/v1.0'
const enc = (p: string) => p.split('/').map(encodeURIComponent).join('/')

export const basePath = () => (process.env.ONEDRIVE_BASE_PATH || '/DMS/zicha-gear').replace(/\/+$/, '')

export const FOLDERS: Record<string, string> = {
  invoice: 'Faktury', receipt: 'Účtenky', warranty: 'Záruční listy', manual: 'Návody', photo: 'Fotky', other: 'Ostatní',
}

async function graph(token: string, path: string, init: RequestInit = {}) {
  const res = await fetch(`${GRAPH}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init.headers } })
  if (!res.ok && res.status !== 404) throw new Error(`Graph ${init.method ?? 'GET'} ${path.split('?')[0]}: ${res.status} ${await res.text()}`)
  return res
}

/** Creates the folder chain if missing. */
export async function ensureFolder(token: string, path: string): Promise<void> {
  const parts = path.split('/').filter(Boolean)
  let cur = ''
  for (const name of parts) {
    const next = `${cur}/${name}`
    const r = await graph(token, `/me/drive/root:${enc(next)}`)
    if (r.status === 404) {
      const parent = cur ? `/me/drive/root:${enc(cur)}:/children` : '/me/drive/root/children'
      const c = await fetch(`${GRAPH}${parent}`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }),
      })
      if (!c.ok && c.status !== 409) throw new Error(`Graph create folder ${next}: ${c.status} ${await c.text()}`)
    }
    cur = next
  }
}

export const safeName = (s: string) => s.replace(/[\\/:*?"<>|#%]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 120) || 'soubor'

/** Upload session for a browser to PUT the file into directly (pre-authenticated URL, chunks of 320 KiB multiples). */
export async function createUploadSession(token: string, folder: string, fileName: string): Promise<string> {
  await ensureFolder(token, folder)
  const r = await graph(token, `/me/drive/root:${enc(`${folder}/${safeName(fileName)}`)}:/createUploadSession`, {
    method: 'POST', body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': 'rename' } }),
  })
  return ((await r.json()) as { uploadUrl: string }).uploadUrl
}

/** Small files (≤ 4 MB) in one request: used by the importers. */
export async function uploadSmall(token: string, folder: string, fileName: string, body: Uint8Array, mime: string) {
  await ensureFolder(token, folder)
  const r = await fetch(`${GRAPH}/me/drive/root:${enc(`${folder}/${safeName(fileName)}`)}:/content?@microsoft.graph.conflictBehavior=rename`, {
    method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': mime }, body: body as BodyInit,
  })
  if (!r.ok) throw new Error(`Graph upload ${fileName}: ${r.status} ${await r.text()}`)
  return toDriveFile(await r.json())
}

export type DriveFile = { itemId: string; path: string; webUrl: string; mimeType?: string; size?: number; name: string }

function toDriveFile(j: { id: string; name: string; webUrl: string; size?: number; file?: { mimeType?: string }; parentReference?: { path?: string } }): DriveFile {
  const parent = (j.parentReference?.path ?? '').replace(/^\/drive\/root:/, '')
  return { itemId: j.id, name: j.name, path: `${decodeURIComponent(parent)}/${j.name}`, webUrl: j.webUrl, size: j.size, mimeType: j.file?.mimeType }
}

export async function getDriveFile(token: string, itemId: string): Promise<DriveFile | null> {
  const r = await graph(token, `/me/drive/items/${encodeURIComponent(itemId)}?$select=id,name,webUrl,size,file,parentReference`)
  return r.status === 404 ? null : toDriveFile(await r.json())
}
