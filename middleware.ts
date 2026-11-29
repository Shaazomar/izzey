import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { erpAccess, isErpPath } from './lib/erp-access';

/**
 * 1. One canonical host: www.izzey.de -> izzey.de (permanent), same path and query.
 * 2. ERP pages require a signed-in user (invoice/payment pages also a billing role), checked before rendering.
 * 3. Remember an explicit language choice: a visitor who picked English (cookie set by the language
 *    switcher) is sent from "/" to "/en". German stays at "/", so crawlers and ads always get German.
 */
export async function middleware(req: NextRequest) {
  const host = req.headers.get('host') || '';
  if (host.toLowerCase().startsWith('www.')) {
    const url = req.nextUrl.clone();
    url.host = host.slice(4);
    url.port = '';
    url.protocol = 'https:';
    return NextResponse.redirect(url, 308);
  }

  const { pathname } = req.nextUrl;
  if (isErpPath(pathname)) {
    const token = await getToken({
      req,
      // Same secret and cookie settings as lib/auth.ts.
      secret: process.env.NEXTAUTH_SECRET || 'izzey-erp-development-super-secret-key',
      secureCookie: process.env.NODE_ENV === 'production',
    });
    const decision = erpAccess(pathname, token);
    if (decision !== 'allow') {
      const url = req.nextUrl.clone();
      url.pathname = decision === 'login' ? '/erp/login' : '/erp/jobs';
      url.search = '';
      return NextResponse.redirect(url, 307);
    }
    return NextResponse.next();
  }

  if (pathname === '/' && req.cookies.get('izzey_lang')?.value === 'en') {
    const url = req.nextUrl.clone();
    url.pathname = '/en';
    const res = NextResponse.redirect(url, 307);
    res.headers.set('Vary', 'Cookie');
    return res;
  }

  return NextResponse.next();
}

export const config = {
  // Everything except Next internals, API routes and static files; plus every ERP path, even one containing a dot.
  matcher: ['/((?!_next/|api/|.*\..*).*)', '/erp/:path*'],
};
