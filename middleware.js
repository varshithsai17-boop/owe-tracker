import { NextResponse } from 'next/server';
import { verifySession, SESSION_COOKIE } from './app/lib/session';

// Protect everything except the unlock screen, the unlock API, static assets,
// and the generated icons/manifest.
export const config = {
  matcher: [
    '/((?!unlock|api/unlock|_next/static|_next/image|favicon.ico|manifest.webmanifest|icon|apple-icon).*)',
  ],
};

export async function middleware(request) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const ok = await verifySession(process.env.SESSION_SECRET, token);
  if (ok) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = '/unlock';
  url.search = '';
  const nextPath = request.nextUrl.pathname + request.nextUrl.search;
  if (nextPath && nextPath !== '/') url.searchParams.set('next', nextPath);
  return NextResponse.redirect(url);
}
