import { createClient } from './supabase/server';

// All queries run through the user's session, so RLS scopes them to that user.

export async function getPeople() {
  const sb = await createClient();
  const { data, error } = await sb
    .from('owe_people')
    .select('id,name')
    .eq('archived', false)
    .order('name');
  if (error) throw error;
  return data || [];
}

// All people incl. hidden, for the manage screen.
export async function getManagePeople() {
  const sb = await createClient();
  const { data, error } = await sb
    .from('owe_people')
    .select('id,name,archived')
    .order('name');
  if (error) throw error;
  return data || [];
}

export async function getDashboard() {
  const sb = await createClient();
  const [{ data: people, error: e1 }, { data: txns, error: e2 }] = await Promise.all([
    sb.from('owe_people').select('id,name'),
    sb.from('owe_transactions').select('person_id,amount,status,txn_date,kind'),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;

  const pendingByPerson = new Map();
  const oldestByPerson = new Map(); // oldest pending owe date (YYYY-MM-DD)
  let overall = 0;
  for (const t of txns || []) {
    if (t.status !== 'pending') continue;
    const amt = Number(t.amount);
    overall += amt;
    pendingByPerson.set(t.person_id, (pendingByPerson.get(t.person_id) || 0) + amt);
    if ((t.kind || 'owe') === 'owe' && amt > 0 && t.txn_date) {
      const prev = oldestByPerson.get(t.person_id);
      if (!prev || t.txn_date < prev) oldestByPerson.set(t.person_id, t.txn_date);
    }
  }
  const today = new Date();
  const ageDays = (iso) => {
    if (!iso) return 0;
    const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    return Math.max(0, Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(y, m - 1, d)) / 86400000));
  };

  const rows = (people || [])
    .map((p) => {
      const oldest = oldestByPerson.get(p.id) || null;
      return { id: p.id, name: p.name, owed: pendingByPerson.get(p.id) || 0, oldest, ageDays: ageDays(oldest) };
    })
    .filter((r) => Math.round(r.owed * 100) !== 0)
    .sort((a, b) => b.owed - a.owed);

  const count = rows.filter((r) => r.owed > 0).length;
  const topOwed = rows.length ? Math.max(...rows.map((r) => r.owed)) : 0;

  return { overall, count, rows, topOwed, totalPeople: (people || []).length };
}

export async function getPerson(id) {
  const sb = await createClient();
  const [
    { data: person, error: e1 },
    { data: txns, error: e2 },
    { data: settlements },
  ] = await Promise.all([
    sb.from('owe_people').select('id,name').eq('id', id).single(),
    sb
      .from('owe_transactions')
      .select('*')
      .eq('person_id', id)
      .order('txn_date', { ascending: false })
      .order('created_at', { ascending: false }),
    sb
      .from('owe_settlements')
      .select('id,amount,method,note,settled_on,full_settle,created_at')
      .eq('person_id', id)
      .order('created_at', { ascending: false }),
  ]);
  if (e1 || !person) return null;
  if (e2) throw e2;

  const list = txns || [];
  const current = list
    .filter((t) => t.status === 'pending')
    .reduce((s, t) => s + Number(t.amount), 0);
  // Lifetime total counts real owes only, not settle-up payments.
  const total = list
    .filter((t) => (t.kind || 'owe') === 'owe')
    .reduce((s, t) => s + Number(t.amount), 0);
  const pendingCount = list.filter((t) => t.status === 'pending' && (t.kind || 'owe') === 'owe').length;

  return { person, txns: list, current, total, pendingCount, settlements: settlements || [] };
}

export async function getAllTransactions() {
  const sb = await createClient();
  const { data, error } = await sb
    .from('owe_transactions')
    .select('*, owe_people(name)')
    .order('txn_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((t) => ({ ...t, personName: t.owe_people?.name || '—' }));
}

// Messages the WhatsApp sync couldn't parse confidently, waiting for the user.
export async function getUnsure() {
  const sb = await createClient();
  const { data, error } = await sb
    .from('owe_unsure')
    .select('id,text,msg_date,msg_time,kind,reason,created_at')
    .eq('status', 'open')
    .order('msg_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getUnsureCount() {
  const sb = await createClient();
  const { count, error } = await sb
    .from('owe_unsure')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'open');
  if (error) return 0;
  return count || 0;
}

export async function getCurrentUser() {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  return user;
}

// Reminder settings for the signed-in user (UPI ID, name shown in reminders).
export async function getProfile() {
  const sb = await createClient();
  const { data } = await sb.from('owe_profile').select('upi_id,display_name').maybeSingle();
  return data || { upi_id: '', display_name: '' };
}

export async function getAllSettlements() {
  const sb = await createClient();
  const { data, error } = await sb
    .from('owe_settlements')
    .select('id,person_id,amount,method,note,settled_on,full_settle,created_at, owe_people(name)')
    .order('settled_on', { ascending: false });
  if (error) throw error;
  return (data || []).map((s) => ({ ...s, personName: s.owe_people?.name || '—' }));
}
