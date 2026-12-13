import { NextResponse, type NextRequest } from 'next/server'

// Expose the path to server components (the language switch returns to the same page).
export function proxy(req: NextRequest) {
  const h = new Headers(req.headers)
  h.set('x-pathname', req.nextUrl.pathname + req.nextUrl.search)
  return NextResponse.next({ request: { headers: h } })
}

export const config = { matcher: ['/((?!api|admin|_next|favicon).*)'] }
