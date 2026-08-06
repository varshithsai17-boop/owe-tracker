import { admin } from './supabase';

// ---- Read queries (used by server components) ----

export async function getPeople() {
  const sb = admin();
  const { data, error } = await sb.from('owe_people').select('id,name').order('name');
  if (error) throw error;
  return data || [];
}

export async function getDashboard() {
  const sb = admin();
  const [{ data: people, error: e1 }, { data: txns, error: e2 }] = await Promise.all([
    sb.from('owe_people').select('id,name'),
    sb.from('owe_transactions').select('person_id,amount,status'),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;

  const pendingByPerson = new Map();
  let overall = 0;
  for (const t of txns || []) {
    if (t.status !== 'pending') continue;
    const amt = Number(t.amount);
    overall += amt;
    pendingByPerson.set(t.person_id, (pendingByPerson.get(t.person_id) || 0) + amt);
  }

  const rows = (people || [])
    .map((p) => ({ id: p.id, name: p.name, owed: pendingByPerson.get(p.id) || 0 }))
    // Hide people who are fully settled (net pending == 0).
    .filter((r) => Math.round(r.owed * 100) !== 0)
    .sort((a, b) => b.owed - a.owed);

  const count = rows.filter((r) => r.owed > 0).length;
  const topOwed = rows.length ? Math.max(...rows.map((r) => r.owed)) : 0;

  return { overall, count, rows, topOwed, totalPeople: (people || []).length };
}

export async function getPerson(id) {
  const sb = admin();
  const [{ data: person, error: e1 }, { data: txns, error: e2 }] = await Promise.all([
    sb.from('owe_people').select('id,name').eq('id', id).single(),
    sb
      .from('owe_transactions')
      .select('*')
      .eq('person_id', id)
      .order('txn_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);
  if (e1 || !person) return null;
  if (e2) throw e2;

  const list = txns || [];
  const current = list
    .filter((t) => t.status === 'pending')
    .reduce((s, t) => s + Number(t.amount), 0);
  const total = list.reduce((s, t) => s + Number(t.amount), 0);
  const pendingCount = list.filter((t) => t.status === 'pending').length;

  return { person, txns: list, current, total, pendingCount };
}

export async function getSetting(key) {
  const sb = admin();
  const { data, error } = await sb
    .from('owe_settings')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return data ? data.value : null;
}

// Whether a custom PIN has been set in the DB (vs. still on the APP_PIN bootstrap).
export async function hasCustomPin() {
  return (await getSetting('pin_hash')) !== null;
}

export async function getAllTransactions() {
  const sb = admin();
  const { data, error } = await sb
    .from('owe_transactions')
    .select('*, owe_people(name)')
    .order('txn_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((t) => ({
    ...t,
    personName: t.owe_people?.name || '—',
  }));
}
