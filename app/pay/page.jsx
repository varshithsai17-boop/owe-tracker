import { createClient } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { formatMoney } from '@/app/lib/format';
import CopyButton from '@/app/components/CopyButton';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pay', robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Shell({ children }) {
  return <div className="pay-wrap">{children}</div>;
}

/**
 * Public pay page linked from reminders: /pay?u=<user id>&am=<amount>&tn=<note>
 * The payee's UPI ID comes from their saved profile (never from the link), so a
 * link can't be edited to send money somewhere else.
 */
export default async function PayPage({ searchParams }) {
  const sp = await searchParams;
  const uid = String(sp?.u || '');
  const amount = Math.round(Number(sp?.am) * 100) / 100;
  const note = String(sp?.tn || 'Owes').replace(/[^\p{L}\p{N} .,'&()-]/gu, '').slice(0, 60) || 'Owes';

  if (!UUID.test(uid) || !Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
    return (
      <Shell>
        <h1 className="unlock-title">Pay link not valid</h1>
        <p className="unlock-sub">Ask for a new link.</p>
      </Shell>
    );
  }

  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
  const { data } = await sb.rpc('get_pay_profile', { p_user: uid });
  const profile = Array.isArray(data) ? data[0] : null;

  if (!profile?.upi_id) {
    return (
      <Shell>
        <h1 className="unlock-title">This pay link isn’t active</h1>
        <p className="unlock-sub">The person hasn’t added a UPI ID yet.</p>
      </Shell>
    );
  }

  const name = profile.display_name || profile.upi_id;
  const upi =
    `upi://pay?pa=${encodeURIComponent(profile.upi_id)}` +
    `&pn=${encodeURIComponent(profile.display_name || '')}` +
    `&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
  const qr = await QRCode.toString(upi, {
    type: 'svg',
    margin: 1,
    width: 220,
    color: { dark: '#000000', light: '#ffffff' },
  });

  return (
    <Shell>
      <div className="unlock-logo">₹</div>
      <p className="unlock-sub" style={{ margin: 0 }}>Pay {name}</p>
      <p className="pay-amount">{formatMoney(amount)}</p>
      <p className="unlock-sub" style={{ marginTop: -8 }}>{note}</p>

      <a className="btn btn-primary pay-btn" href={upi}>
        Pay with a UPI app
      </a>

      <div className="pay-qr" dangerouslySetInnerHTML={{ __html: qr }} />
      <p className="unlock-sub" style={{ margin: 0 }}>Or scan with any UPI app</p>

      <div className="pay-upi">
        <span>{profile.upi_id}</span>
        <CopyButton text={profile.upi_id} />
      </div>

      <p className="pay-foot">
        Opens GPay, PhonePe, Paytm or any UPI app on your phone. Check the name shown in your app before you pay.
      </p>
    </Shell>
  );
}
