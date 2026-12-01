import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Tijdelijk uitgeschakeld - Vercel Dubai (dxb1) incident
// Origineel in middleware.ts.backup - na incident herstel, restore
export function middleware(request: NextRequest) {
  return NextResponse.next()
}

export const config = {
  matcher: [],
}
