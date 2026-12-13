import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getViewer } from '@/lib/auth/guard'
import { basePath, getDriveFile } from '@/lib/onedrive/graph'
import { payload } from '@/lib/payload'
import { DOC_KINDS, values } from '@/collections/labels'

const body = z.object({
  driveItemId: z.string().min(1),
  title: z.string().min(1).max(200),
  kind: z.enum(values(DOC_KINDS) as [string, ...string[]]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  itemId: z.string().optional(),
  purchaseId: z.string().optional(),
})

// Records an uploaded OneDrive file as a document and links it. The file must be inside the app's folder.
export async function POST(req: Request) {
  const v = await getViewer()
  if (!v) return NextResponse.json({ error: 'signed_out' }, { status: 401 })
  if (!v.accessToken) return NextResponse.json({ error: 'no_onedrive' }, { status: 400 })
  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  const b = parsed.data
  const file = await getDriveFile(v.accessToken, b.driveItemId)
  if (!file || !file.path.startsWith(`${basePath()}/`)) return NextResponse.json({ error: 'outside_folder' }, { status: 400 })

  const p = await payload()
  const doc = await p.create({
    collection: 'documents',
    data: { title: b.title, kind: b.kind as never, date: b.date, onedrive: { itemId: file.itemId, path: file.path, webUrl: file.webUrl, mimeType: file.mimeType, size: file.size } },
  })
  if (b.purchaseId && b.kind === 'invoice') {
    await p.update({ collection: 'purchases', id: b.purchaseId, data: { invoice: doc.id } })
  } else if (b.itemId) {
    const item = await p.findByID({ collection: 'items', id: b.itemId, depth: 0 })
    const docs = ((item.documents ?? []) as (string | { id: string })[]).map((d) => (typeof d === 'string' ? d : d.id))
    await p.update({
      collection: 'items', id: b.itemId,
      data: b.kind === 'photo' && !item.photo ? { photo: doc.id } : { documents: [...docs, doc.id] },
    })
  }
  return NextResponse.json({ documentId: doc.id, webUrl: file.webUrl })
}
