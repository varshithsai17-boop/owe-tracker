'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/app/lib/supabase/client';

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/';
  const supabase = createClient();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e?.preventDefault();
    if (busy) return;
    setError('');
    setMessage('');
    const em = email.trim();
    if (!em || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password });
        if (error) {
          setError(error.message);
          return;
        }
        await supabase.rpc('claim_orphan_owes');
        router.replace(next);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({ email: em, password });
        if (error) {
          setError(error.message);
          return;
        }
        if (data.session) {
          await supabase.rpc('claim_orphan_owes');
          router.replace(next);
          router.refresh();
        } else {
          setMessage('Account created. Check your email to confirm, then sign in.');
          setMode('signin');
        }
      }
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="unlock-wrap">
      <div className="unlock-logo">₹</div>
      <div style={{ textAlign: 'center' }}>
        <h1 className="unlock-title">Owes Tracker</h1>
        <p className="unlock-sub">
          {mode === 'signin' ? 'Sign in to your account' : 'Create your account'}
        </p>
      </div>

      <form onSubmit={submit} style={{ width: '100%', maxWidth: 340 }}>
        {error ? <div className="form-error">{error}</div> : null}
        {message ? (
          <div
            className="form-error"
            style={{
              color: 'var(--accent)',
              background: 'rgba(48,209,88,0.12)',
            }}
          >
            {message}
          </div>
        ) : null}

        <div className="field">
          <label>Email</label>
          <input
            className="input"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            className="input"
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? <span className="spin" /> : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>
      </form>

      <button
        className="btn btn-ghost"
        style={{ maxWidth: 340, background: 'transparent' }}
        onClick={() => {
          setMode(mode === 'signin' ? 'signup' : 'signin');
          setError('');
          setMessage('');
        }}
        disabled={busy}
      >
        {mode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}
      </button>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="unlock-wrap"><div className="unlock-logo">₹</div></div>}>
      <Login />
    </Suspense>
  );
}
