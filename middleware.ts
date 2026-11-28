import { NextRequest, NextResponse } from 'next/server';

/**
 * 1. One canonical host: www.izzey.de -> izzey.de (permanent), same path and query.
 * 2. Remember an explicit language choice: a visitor who picked English (cookie set by the language
 *    switcher) is sent from "/" to "/en". German stays at "/", so crawlers and ads always get German.
 */
export function middleware(req: NextRequest) {
  const host = req.headers.get('host') || '';
  if (host.toLowerCase().startsWith('www.')) {
    const url = req.nextUrl.clone();
    url.host = host.slice(4);
    url.port = '';
    url.protocol = 'https:';
    return NextResponse.redirect(url, 308);
  }

  if (req.nextUrl.pathname === '/' && req.cookies.get('izzey_lang')?.value === 'en') {
    const url = req.nextUrl.clone();
    url.pathname = '/en';
    const res = NextResponse.redirect(url, 307);
    res.headers.set('Vary', 'Cookie');
    return res;
  }

  return NextResponse.next();
}

export const config = {
  // Everything except Next internals, API routes and static files.
  matcher: ['/((?!_next/|api/|.*\\..*).*)'],
};
