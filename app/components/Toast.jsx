'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastCtx = createContext(null);

export function useToast() {
  return useContext(ToastCtx) || { show: () => {} };
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null); // { id, message, undo }
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  const seq = useRef(0);

  const hide = useCallback(() => {
    setVisible(false);
    clearTimeout(timer.current);
  }, []);

  const show = useCallback((message, opts = {}) => {
    seq.current += 1;
    setToast({ id: seq.current, message, undo: opts.undo || null });
    setBusy(false);
    setVisible(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), opts.duration || 4500);
  }, []);

  // Remove the node after the exit transition so it fully unmounts.
  useEffect(() => {
    if (!visible && toast) {
      const t = setTimeout(() => setToast(null), 280);
      return () => clearTimeout(t);
    }
  }, [visible, toast]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const runUndo = useCallback(async () => {
    const fn = toast?.undo;
    if (!fn || busy) return;
    setBusy(true);
    try {
      await fn();
    } catch {}
    hide();
  }, [toast, busy, hide]);

  return (
    <ToastCtx.Provider value={{ show, hide }}>
      {children}
      <div className={'toast-host' + (visible ? ' show' : '')} aria-live="polite">
        {toast ? (
          <div className="toast" role="status">
            <span className="toast-msg">{toast.message}</span>
            {toast.undo ? (
              <button className="toast-undo" onClick={runUndo} disabled={busy}>
                {busy ? 'Undoing…' : 'Undo'}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </ToastCtx.Provider>
  );
}
