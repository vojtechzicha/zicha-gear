import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getViewer } from '@/lib/auth/guard'
import { FOLDERS, basePath, createUploadSession } from '@/lib/onedrive/graph'

const body = z.object({ fileName: z.string().min(1).max(200), kind: z.enum(Object.keys(FOLDERS) as [string, ...string[]]) })

export async function POST(req: Request) {
  const v = await getViewer()
  if (!v) return NextResponse.json({ error: 'signed_out' }, { status: 401 })
  if (!v.accessToken) return NextResponse.json({ error: 'no_onedrive' }, { status: 400 })
  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  const year = new Date().getFullYear()
  const folder = `${basePath()}/${FOLDERS[parsed.data.kind]}/${year}`
  try {
    return NextResponse.json({ uploadUrl: await createUploadSession(v.accessToken, folder, parsed.data.fileName) })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'graph_failed' }, { status: 502 })
  }
}
