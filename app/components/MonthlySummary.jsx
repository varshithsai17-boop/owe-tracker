'use client';

import { useMemo, useState } from 'react';
import { formatMoney } from '@/app/lib/format';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ym = (iso) => String(iso || '').slice(0, 7); // YYYY-MM
const label = (key) => {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
const r2 = (n) => Math.round(n * 100) / 100;

function topN(map, n = 5) {
  return [...map.entries()]
    .map(([k, v]) => ({ key: k, ...v }))
    .sort((a, b) => b.total - a.total)
    .slice(0, n);
}

/**
 * Monthly summary from the user's owes and settle-ups.
 * "Got back" = settle-ups received + owes marked paid one by one (dated by when they were marked).
 */
export default function MonthlySummary({ txns, settlements }) {
  const months = useMemo(() => {
    const set = new Set([ym(new Date().toISOString())]);
    txns.forEach((t) => t.txn_date && set.add(ym(t.txn_date)));
    settlements.forEach((s) => s.settled_on && set.add(ym(s.settled_on)));
    return [...set].sort().reverse(); // newest first
  }, [txns, settlements]);

  const [idx, setIdx] = useState(0);
  const key = months[idx] || months[0];

  const data = useMemo(() => {
    const owes = txns.filter((t) => (t.kind || 'owe') === 'owe');
    const inMonth = owes.filter((t) => ym(t.txn_date) === key);

    const lent = r2(inMonth.filter((t) => t.amount > 0).reduce((s, t) => s + Number(t.amount), 0));
    const borrowed = r2(inMonth.filter((t) => t.amount < 0).reduce((s, t) => s - Number(t.amount), 0));

    const monthSettle = settlements.filter((s) => ym(s.settled_on) === key);
    const singlyPaid = owes.filter((t) => t.status === 'paid' && !t.cleared_by && t.paid_at && ym(t.paid_at) === key);

    const backBy = new Map();
    const add = (name, amt) => {
      const cur = backBy.get(name) || { total: 0, count: 0 };
      backBy.set(name, { total: r2(cur.total + amt), count: cur.count + 1 });
    };
    let gotBack = 0;
    let paidOut = 0;
    monthSettle.forEach((s) => {
      const a = Number(s.amount);
      if (a > 0) {
        gotBack += a;
        add(s.personName, a);
      } else paidOut -= a;
    });
    singlyPaid.forEach((t) => {
      const a = Number(t.amount);
      if (a > 0) {
        gotBack += a;
        add(t.personName, a);
      } else paidOut -= a;
    });

    const stillOutFromMonth = r2(
      inMonth.filter((t) => t.status === 'pending' && t.amount > 0).reduce((s, t) => s + Number(t.amount), 0)
    );
    const outstandingNow = r2(txns.filter((t) => t.status === 'pending').reduce((s, t) => s + Number(t.amount), 0));

    const byPerson = new Map();
    inMonth
      .filter((t) => t.amount > 0)
      .forEach((t) => {
        const cur = byPerson.get(t.personName) || { total: 0, count: 0 };
        byPerson.set(t.personName, { total: r2(cur.total + Number(t.amount)), count: cur.count + 1 });
      });

    const byBill = new Map();
    inMonth
      .filter((t) => t.amount > 0)
      .forEach((t) => {
        const k = (t.description || 'No description').trim();
        const norm = k.toLowerCase();
        const cur = byBill.get(norm) || { total: 0, count: 0, name: k };
        byBill.set(norm, { ...cur, total: r2(cur.total + Number(t.amount)), count: cur.count + 1 });
      });

    return {
      lent,
      borrowed,
      gotBack: r2(gotBack),
      paidOut: r2(paidOut),
      stillOutFromMonth,
      outstandingNow,
      topPeople: topN(byPerson),
      topBills: topN(byBill),
      backBy: topN(backBy),
      count: inMonth.length,
    };
  }, [txns, settlements, key]);

  return (
    <div className="monthly">
      <div className="month-nav">
        <button className="bar-btn" onClick={() => setIdx((i) => Math.min(i + 1, months.length - 1))} disabled={idx >= months.length - 1} aria-label="Previous month">
          ‹
        </button>
        <span className="month-label">{label(key)}</span>
        <button className="bar-btn" onClick={() => setIdx((i) => Math.max(i - 1, 0))} disabled={idx === 0} aria-label="Next month">
          ›
        </button>
      </div>

      <div className="stat-strip">
        <div className="stat">
          <div className="s-label">Lent</div>
          <div className="s-val">{formatMoney(data.lent)}</div>
        </div>
        <div className="stat">
          <div className="s-label">Got back</div>
          <div className="s-val amt-ok">{formatMoney(data.gotBack)}</div>
        </div>
      </div>
      <div className="stat-strip">
        <div className="stat">
          <div className="s-label">Still out from {MONTHS[Number(key.slice(5, 7)) - 1].slice(0, 3)}</div>
          <div className="s-val">{formatMoney(data.stillOutFromMonth)}</div>
        </div>
        <div className="stat">
          <div className="s-label">Outstanding now</div>
          <div className="s-val">{formatMoney(data.outstandingNow)}</div>
        </div>
      </div>
      {data.borrowed || data.paidOut ? (
        <div className="stat-strip">
          <div className="stat">
            <div className="s-label">You owed others</div>
            <div className="s-val amt-neg">{formatMoney(data.borrowed)}</div>
          </div>
          <div className="stat">
            <div className="s-label">You paid back</div>
            <div className="s-val">{formatMoney(data.paidOut)}</div>
          </div>
        </div>
      ) : null}

      {data.topPeople.length ? (
        <>
          <div className="section-head">
            <span className="section-title">Lent most to</span>
          </div>
          <div className="people">
            {data.topPeople.map((p) => (
              <div className="person-card" key={p.key} style={{ cursor: 'default' }}>
                <div className="person-main">
                  <div className="person-name">{p.key}</div>
                  <div className="person-cap" style={{ marginTop: 2 }}>
                    {p.count} {p.count === 1 ? 'owe' : 'owes'}
                  </div>
                </div>
                <div className="person-amt">{formatMoney(p.total)}</div>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {data.topBills.length ? (
        <>
          <div className="section-head">
            <span className="section-title">Biggest bills</span>
          </div>
          <div className="people">
            {data.topBills.map((b) => (
              <div className="person-card" key={b.key} style={{ cursor: 'default' }}>
                <div className="person-main">
                  <div className="person-name">{b.name}</div>
                  <div className="person-cap" style={{ marginTop: 2 }}>
                    {b.count} {b.count === 1 ? 'person' : 'people'}
                  </div>
                </div>
                <div className="person-amt">{formatMoney(b.total)}</div>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {data.backBy.length ? (
        <>
          <div className="section-head">
            <span className="section-title">Paid you back</span>
          </div>
          <div className="people">
            {data.backBy.map((p) => (
              <div className="person-card" key={p.key} style={{ cursor: 'default' }}>
                <div className="person-main">
                  <div className="person-name">{p.key}</div>
                </div>
                <div className="person-amt amt-ok">{formatMoney(p.total)}</div>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {!data.count && !data.gotBack ? (
        <div className="empty">
          <p>Nothing recorded in {label(key)}.</p>
        </div>
      ) : null}

      <p className="lt-sub" style={{ margin: '14px 16px 0', lineHeight: 1.45, fontSize: 13 }}>
        “Got back” counts settle-ups, and owes marked paid one at a time from 11 Dec 2026 (the app didn’t record when
        earlier ones were marked paid).
      </p>
    </div>
  );
}
