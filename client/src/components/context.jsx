import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { api } from '../api.js';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const toast = useCallback((msg, type = 'info') => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const push = {
    success: (m) => toast(m, 'success'),
    error: (m) => toast(m, 'error'),
    info: (m) => toast(m, 'info'),
  };

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toast-wrap">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type === 'error' ? 'error' : t.type === 'success' ? 'success' : ''}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [notifUnread, setNotifUnread] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);

  const reloadUsers = useCallback(async () => {
    try {
      const d = await api.get('/users');
      setUsers(d.data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (currentUser) localStorage.setItem('crm_current_user', JSON.stringify(currentUser));
  }, [currentUser]);

  return (
    <Ctx.Provider value={{ settings, setSettings, users, setUsers, reloadUsers, notifUnread, setNotifUnread, currentUser, setCurrentUser }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAsyncData(fn, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    fn()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { data, error, loading, reload };
}

export function useConfirm() {
  const [state, setState] = useState(null);
  const confirm = (msg, onYes) => setState({ msg, onYes });
  const Close = () => setState(null);
  const el = state ? (
    <div className="overlay" onClick={Close}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-body" style={{ textAlign: 'center', padding: '28px 24px' }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--danger-soft)', color: 'var(--danger)', display: 'grid', placeItems: 'center', margin: '0 auto 14px', fontSize: 24 }}>!</div>
          <b style={{ fontSize: 15 }}>Confirmar exclusão</b>
          <p style={{ color: 'var(--text-2)', fontSize: 13.5, marginTop: 6 }}>{state.msg}</p>
        </div>
        <div className="modal-foot" style={{ justifyContent: 'center' }}>
          <button className="btn btn-outline" onClick={Close}>Cancelar</button>
          <button className="btn btn-danger" onClick={() => { state.onYes(); Close(); }}>Excluir</button>
        </div>
      </div>
    </div>
  ) : null;
  return { confirm, el };
}
