import { createClient } from '@/app/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Quote a CSV cell; text that starts with = + - @ gets a leading ' so a
// spreadsheet never runs it as a formula.
function cell(v, isText = true) {
  let s = v == null ? '' : String(v);
  if (isText && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** GET /export            → all your owes + settle-ups
 *  GET /export?person=<id> → one person */
export async function GET(request) {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return new Response('Not signed in', { status: 401 });

  const personId = new URL(request.url).searchParams.get('person');
  if (personId && !UUID.test(personId)) return new Response('Bad person', { status: 400 });

  let tq = sb
    .from('owe_transactions')
    .select('txn_date,amount,description,status,note,source,kind,owe_people(name)')
    .order('txn_date', { ascending: true })
    .order('created_at', { ascending: true });
  let sq = sb
    .from('owe_settlements')
    .select('settled_on,amount,method,note,full_settle,owe_people(name)')
    .order('settled_on', { ascending: true });
  if (personId) {
    tq = tq.eq('person_id', personId);
    sq = sq.eq('person_id', personId);
  }
  const [{ data: txns, error: e1 }, { data: settles, error: e2 }] = await Promise.all([tq, sq]);
  if (e1 || e2) return new Response('Could not export', { status: 500 });

  const rows = [['Date', 'Person', 'Type', 'Description', 'Amount (INR)', 'Status', 'Note', 'Source']];
  for (const t of txns || []) {
    rows.push([
      cell(t.txn_date),
      cell(t.owe_people?.name || ''),
      cell(t.kind === 'payment' ? 'Paid back' : Number(t.amount) < 0 ? 'You owe' : 'Owes you'),
      cell(t.description),
      cell(Number(t.amount).toFixed(2), false),
      cell(t.status),
      cell(t.note),
      cell(t.source || 'app'),
    ]);
  }
  for (const s of settles || []) {
    rows.push([
      cell(s.settled_on),
      cell(s.owe_people?.name || ''),
      cell('Settle-up'),
      cell(`${Number(s.amount) > 0 ? 'They paid you' : 'You paid them'}${s.method ? ' · ' + s.method : ''}${s.full_settle ? ' · in full' : ''}`),
      cell(Number(s.amount).toFixed(2), false),
      cell('done'),
      cell(s.note),
      cell('app'),
    ]);
  }

  const who = personId ? (txns?.[0]?.owe_people?.name || settles?.[0]?.owe_people?.name || 'person') : 'all';
  const safe = who.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'owes';
  const today = new Date().toISOString().slice(0, 10);
  const body = '﻿' + rows.map((r) => r.join(',')).join('\r\n') + '\r\n';

  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="owes-${safe}-${today}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
