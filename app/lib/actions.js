'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from './supabase/server';

// Find a person by name (case-insensitive) or create them. RLS scopes to the user.
async function resolvePersonId(sb, name) {
  const clean = String(name || '').trim();
  if (!clean) return { error: 'Missing a name.' };
  const { data: existing } = await sb.from('owe_people').select('id').ilike('name', clean).limit(1);
  if (existing && existing.length) return { id: existing[0].id };
  const { data: created, error } = await sb
    .from('owe_people')
    .insert({ name: clean })
    .select('id')
    .single();
  if (error) return { error: `Could not create ${clean}: ${error.message}` };
  return { id: created.id };
}

const r2 = (n) => Math.round(Number(n) * 100) / 100;

function revalidateAll(personId) {
  revalidatePath('/');
  revalidatePath('/history');
  if (personId) revalidatePath(`/person/${personId}`);
}

/**
 * Add a new owe for the current user. `personId` (existing) OR `personName`
 * (select-or-create). Amount may be negative. `user_id` is set by the column
 * default (auth.uid()), enforced by RLS.
 */
export async function addOwe(input) {
  const sb = await createClient();

  let personId = input.personId || null;
  const name = (input.personName || '').trim();

  if (!personId) {
    if (!name) return { error: 'Please choose or type a person.' };
    const { data: existing } = await sb
      .from('owe_people')
      .select('id')
      .ilike('name', name)
      .limit(1);
    if (existing && existing.length) {
      personId = existing[0].id;
    } else {
      const { data: created, error } = await sb
        .from('owe_people')
        .insert({ name })
        .select('id')
        .single();
      if (error) return { error: 'Could not create person: ' + error.message };
      personId = created.id;
    }
  }

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount === 0) {
    return { error: 'Enter a non-zero amount.' };
  }

  const row = {
    person_id: personId,
    amount,
    description: (input.description || '').trim(),
    note: (input.note || '').trim(),
    status: 'pending',
  };
  if (input.date) row.txn_date = input.date;

  const { data: created, error } = await sb
    .from('owe_transactions')
    .insert(row)
    .select('id')
    .single();
  if (error) return { error: error.message };

  revalidateAll(personId);
  return { ok: true, personId, id: created?.id };
}

export async function restoreTransaction(rowIn) {
  const sb = await createClient();
  const insert = {
    person_id: rowIn.person_id,
    amount: Number(rowIn.amount),
    description: rowIn.description || '',
    note: rowIn.note || '',
    status: rowIn.status === 'paid' ? 'paid' : 'pending',
  };
  if (rowIn.id) insert.id = rowIn.id;
  if (rowIn.txn_date) insert.txn_date = String(rowIn.txn_date).slice(0, 10);
  if (rowIn.created_at) insert.created_at = rowIn.created_at;

  const { error } = await sb.from('owe_transactions').insert(insert);
  if (error) return { error: error.message };
  revalidateAll(rowIn.person_id);
  return { ok: true };
}

export async function updateTransaction(id, fields) {
  const sb = await createClient();
  const patch = {};
  if (fields.amount !== undefined) {
    const a = Number(fields.amount);
    if (!Number.isFinite(a) || a === 0) return { error: 'Enter a non-zero amount.' };
    patch.amount = a;
  }
  if (fields.description !== undefined) patch.description = String(fields.description).trim();
  if (fields.note !== undefined) patch.note = String(fields.note).trim();
  if (fields.date !== undefined && fields.date) patch.txn_date = fields.date;
  if (fields.status !== undefined) patch.status = fields.status === 'paid' ? 'paid' : 'pending';

  const { data, error } = await sb
    .from('owe_transactions')
    .update(patch)
    .eq('id', id)
    .select('person_id')
    .single();
  if (error) return { error: error.message };

  revalidateAll(data?.person_id);
  return { ok: true };
}

export async function setStatus(id, status) {
  return updateTransaction(id, { status });
}

export async function deleteTransaction(id) {
  const sb = await createClient();
  const { data, error } = await sb
    .from('owe_transactions')
    .delete()
    .eq('id', id)
    .select('person_id')
    .single();
  if (error) return { error: error.message };

  revalidateAll(data?.person_id);
  return { ok: true };
}

/**
 * Settle up with a person (Splitwise-style). `amount` is the positive amount
 * paid; the database works out the direction from the balance. The full
 * balance clears every pending owe; less records a "paid back" entry.
 */
export async function settleUp({ personId, amount, method = '', note = '', date }) {
  const sb = await createClient();
  const a = Number(amount);
  if (!personId) return { error: 'Choose a person.' };
  if (!Number.isFinite(a) || a <= 0) return { error: 'Enter an amount.' };
  const { data, error } = await sb.rpc('settle_up', {
    p_person: personId,
    p_amount: a,
    p_method: method || '',
    p_note: note || '',
    p_date: date || null,
  });
  if (error) return { error: error.message };
  revalidateAll(personId);
  return { ok: true, id: data };
}

export async function undoSettlement(id) {
  const sb = await createClient();
  const { data, error } = await sb.rpc('undo_settlement', { p_settlement: id });
  if (error) return { error: error.message };
  revalidateAll(data);
  return { ok: true };
}

export async function setUnsureStatus(id, status) {
  const sb = await createClient();
  const allowed = ['open', 'resolved', 'dismissed'];
  if (!allowed.includes(status)) return { error: 'Bad status' };
  const { error } = await sb.from('owe_unsure').update({ status }).eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/');
  revalidatePath('/unsure');
  return { ok: true };
}

export async function setPersonArchived(id, archived) {
  const sb = await createClient();
  const { error } = await sb
    .from('owe_people')
    .update({ archived: !!archived })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/');
  revalidatePath('/settings');
  return { ok: true };
}

export async function renamePerson(id, name) {
  const sb = await createClient();
  const trimmed = (name || '').trim();
  if (!trimmed) return { error: 'Name cannot be empty.' };
  const { error } = await sb.from('owe_people').update({ name: trimmed }).eq('id', id);
  if (error) return { error: error.message };
  revalidateAll(id);
  return { ok: true };
}

export async function deletePerson(id) {
  const sb = await createClient();
  const { error } = await sb.from('owe_people').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/');
  revalidatePath('/history');
  return { ok: true };
}

/**
 * Split a bill. `shares` = [{ name, amount }] for everyone EXCEPT the user.
 * payer "me": each person owes you their share.
 * payer = someone else: you owe that person your share (myShare); nobody owes you.
 * The user's own share is never stored as an owe.
 */
export async function splitBill({ description, date, total, payer = 'me', myShare = 0, shares = [] }) {
  const sb = await createClient();
  const t = r2(total);
  if (!(t > 0)) return { error: 'Enter the total bill.' };
  const clean = (shares || [])
    .map((x) => ({ name: String(x.name || '').trim(), amount: r2(x.amount) }))
    .filter((x) => x.name);
  if (!clean.length) return { error: 'Add at least one other person.' };
  if (clean.some((x) => !(x.amount >= 0))) return { error: 'A share is not a valid amount.' };
  const mine = r2(myShare || 0);
  const sum = r2(clean.reduce((a, x) => a + x.amount, 0) + mine);
  if (Math.abs(sum - t) > 1) return { error: `Shares add up to ₹${sum}, not ₹${t}.` };

  const desc = String(description || '').trim();
  const note = `Split of ₹${t}`;
  const rows = [];

  if (!payer || payer === 'me') {
    for (const x of clean) {
      if (x.amount <= 0) continue;
      const p = await resolvePersonId(sb, x.name);
      if (p.error) return { error: p.error };
      rows.push({ person_id: p.id, amount: x.amount });
    }
  } else {
    if (!(mine > 0)) return { error: "Your share is ₹0, so you don't owe anyone." };
    const p = await resolvePersonId(sb, payer);
    if (p.error) return { error: p.error };
    rows.push({ person_id: p.id, amount: -mine });
  }
  if (!rows.length) return { error: 'Nothing to add.' };

  const insert = rows.map((r) => ({
    ...r,
    description: desc,
    note,
    status: 'pending',
    ...(date ? { txn_date: date } : {}),
  }));
  const { data, error } = await sb.from('owe_transactions').insert(insert).select('id,person_id');
  if (error) return { error: error.message };
  revalidatePath('/');
  revalidatePath('/history');
  for (const r of data || []) revalidatePath(`/person/${r.person_id}`);
  return { ok: true, ids: (data || []).map((r) => r.id), count: (data || []).length };
}

// Used by the Undo on a split bill.
export async function deleteTransactions(ids) {
  const sb = await createClient();
  if (!Array.isArray(ids) || !ids.length) return { ok: true };
  const { error } = await sb.from('owe_transactions').delete().in('id', ids);
  if (error) return { error: error.message };
  revalidatePath('/');
  revalidatePath('/history');
  return { ok: true };
}

export async function saveProfile({ upiId = '', displayName = '' }) {
  const sb = await createClient();
  const upi = String(upiId).trim();
  if (upi && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/.test(upi)) {
    return { error: "That doesn't look like a UPI ID (e.g. name@okaxis)." };
  }
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: 'Not signed in.' };
  const { error } = await sb.from('owe_profile').upsert({
    user_id: user.id,
    upi_id: upi,
    display_name: String(displayName).trim().slice(0, 60),
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: error.message };
  revalidatePath('/settings');
  return { ok: true };
}
