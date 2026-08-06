import { NextResponse } from 'next/server';
import { signSession, SESSION_COOKIE } from '@/app/lib/session';
import { getSetting } from '@/app/lib/db';
import { hashPin } from '@/app/lib/pin';

export const runtime = 'nodejs';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const pin = String(body.pin ?? '');
  if (pin.length === 0) {
    return NextResponse.json({ error: 'Enter your PIN.' }, { status: 401 });
  }

  const secret = process.env.SESSION_SECRET;

  // Prefer a custom PIN stored in the DB; otherwise fall back to APP_PIN bootstrap.
  let valid = false;
  const storedHash = await getSetting('pin_hash').catch(() => null);
  if (storedHash) {
    valid = (await hashPin(secret, pin)) === storedHash;
  } else if (process.env.APP_PIN) {
    valid = pin === String(process.env.APP_PIN);
  } else {
    return NextResponse.json(
      { error: 'No PIN configured (set APP_PIN).' },
      { status: 500 }
    );
  }

  if (!valid) {
    return NextResponse.json({ error: 'Incorrect PIN.' }, { status: 401 });
  }

  const token = await signSession(secret);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
