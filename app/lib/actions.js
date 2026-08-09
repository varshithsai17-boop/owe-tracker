'use server';

import { revalidatePath } from 'next/cache';
import { admin } from './supabase';
import { getSetting } from './db';
import { hashPin, isValidPinFormat } from './pin';

function revalidateAll(personId) {
  revalidatePath('/');
  revalidatePath('/history');
  if (personId) revalidatePath(`/person/${personId}`);
}

/**
 * Add a new owe. `personId` (existing) OR `personName` (select-or-create).
 * Amount may be negative (adjustment / partial repayment).
 */
export async function addOwe(input) {
  const sb = admin();

  let personId = input.personId || null;
  const name = (input.personName || '').trim();

  if (!personId) {
    if (!name) return { error: 'Please choose or type a person.' };
    // Match existing name case-insensitively (ilike with no wildcards == equality).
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

/** Re-insert a previously deleted transaction (for Undo of a delete). */
export async function restoreTransaction(row) {
  const sb = admin();
  const insert = {
    person_id: row.person_id,
    amount: Number(row.amount),
    description: row.description || '',
    note: row.note || '',
    status: row.status === 'paid' ? 'paid' : 'pending',
  };
  if (row.id) insert.id = row.id;
  if (row.txn_date) insert.txn_date = String(row.txn_date).slice(0, 10);
  if (row.created_at) insert.created_at = row.created_at;

  const { error } = await sb.from('owe_transactions').insert(insert);
  if (error) return { error: error.message };
  revalidateAll(row.person_id);
  return { ok: true };
}

export async function updateTransaction(id, fields) {
  const sb = admin();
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
  const sb = admin();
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

export async function renamePerson(id, name) {
  const sb = admin();
  const trimmed = (name || '').trim();
  if (!trimmed) return { error: 'Name cannot be empty.' };
  const { error } = await sb.from('owe_people').update({ name: trimmed }).eq('id', id);
  if (error) return { error: error.message };
  revalidateAll(id);
  return { ok: true };
}

/**
 * Change the unlock PIN. Verifies the current PIN against the stored hash
 * (or the APP_PIN bootstrap if none set yet), then stores the new hash.
 */
export async function changePin(currentPin, newPin, confirmPin) {
  const secret = process.env.SESSION_SECRET;

  if (!isValidPinFormat(newPin)) return { error: 'New PIN must be 4–12 digits.' };
  if (String(newPin) !== String(confirmPin)) return { error: 'New PINs do not match.' };

  const storedHash = await getSetting('pin_hash');
  let currentOk;
  if (storedHash) {
    currentOk = (await hashPin(secret, String(currentPin))) === storedHash;
  } else {
    currentOk = String(currentPin) === String(process.env.APP_PIN || '');
  }
  if (!currentOk) return { error: 'Current PIN is incorrect.' };

  const sb = admin();
  const newHash = await hashPin(secret, String(newPin));
  const { error } = await sb
    .from('owe_settings')
    .upsert({ key: 'pin_hash', value: newHash, updated_at: new Date().toISOString() });
  if (error) return { error: error.message };

  return { ok: true };
}

export async function deletePerson(id) {
  const sb = admin();
  // owe_transactions cascade-delete via FK.
  const { error } = await sb.from('owe_people').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/');
  revalidatePath('/history');
  return { ok: true };
}
