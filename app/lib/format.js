// Currency + date helpers, safe to use on both server and client.

export function formatMoney(amount) {
  const n = Number(amount) || 0;
  const abs = Math.abs(n);
  const hasPaise = Math.round(abs * 100) % 100 !== 0;
  const body = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${n < 0 ? '-' : ''}₹${body}`;
}

// For the amount input default / editing (plain number string, no symbol).
export function toAmountString(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '';
  return Number.isInteger(n) ? String(n) : String(n);
}

export function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function formatDate(iso) {
  if (!iso) return '';
  // iso is a YYYY-MM-DD string from a Postgres `date` column.
  const [y, m, day] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y || !m || !day) return String(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day} ${months[m - 1]} ${y}`;
}

export function formatDateShort(iso) {
  if (!iso) return '';
  const [, m, day] = String(iso).slice(0, 10).split('-').map(Number);
  if (!m || !day) return String(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day} ${months[m - 1]}`;
}
