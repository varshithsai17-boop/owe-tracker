import { updateSession } from './app/lib/supabase/middleware';

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon|apple-icon).*)',
  ],
};

export async function middleware(request) {
  return updateSession(request);
}
