import { useState, useEffect, useRef } from 'react';
import { api } from '../api.js';
import { useAsyncData, useToast, useApp } from '../components/context.jsx';
import { Modal, Field, EmptyState, SkeletonRows, Avatar } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { fmtDate } from '../format.js';

const CONV_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

export default function Messages({ qs }) {
  const { data, loading, reload } = useAsyncData(() => api.get('/messages/conversations'), []);
  const [convId, setConvId] = useState(null);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const toast = useToast();
  const { currentUser } = useApp();
  const [composeOpen, setComposeOpen] = useState(false);
  const [compose, setCompose] = useState({ channel: 'whatsapp', client_id: '', body: '' });
  const [clients, setClients] = useState([]);
  const endRef = useRef(null);

  const convs = data?.conversations || [];
  const active = convs.find((c) => c.id === convId);

  useEffect(() => {
    if (convId && active) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [convId, active]);

  useEffect(() => {
    if (!active) return;
    const t = setInterval(async () => {
      try {
        const d = await api.get('/messages/conversations');
        const next = d.conversations.find((c) => c.id === active.id);
        if (next && next.messages.length !== active.messages.length) reload();
      } catch { /* ignore */ }
    }, 10000);
    return () => clearInterval(t);
  }, [convId, active]);

  const openCompose = async () => {
    setComposeOpen(true);
    try {
      const d = await api.clients('?limit=200');
      setClients(d.data || []);
    } catch { /* ignore */ }
  };

  const send = async () => {
    if (!body.trim()) return;
    setSending(true);
    try {
      await api.post('/messages', { client_id: convId, content: body, direction: 'outbound', channel: active?.channel || 'whatsapp', user_id: currentUser?.id || null });
      toast.success('Mensagem enviada!');
      setBody('');
      reload();
    } catch (e) { toast.error(e.message); } finally { setSending(false); }
  };

  const sendCompose = async () => {
    if (!compose.client_id || !compose.body.trim()) return toast.error('Selecione o cliente e escreva a mensagem');
    try {
      await api.post('/messages', { client_id: Number(compose.client_id), content: compose.body, direction: 'outbound', channel: compose.channel, user_id: currentUser?.id || null });
      toast.success('Mensagem enviada!');
      setComposeOpen(false);
      setCompose({ channel: 'whatsapp', client_id: '', body: '' });
      setConvId(Number(compose.client_id));
      reload();
    } catch (e) { toast.error(e.message); }
  };

  const colorFor = (s) => CONV_COLORS[(s || '').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) % CONV_COLORS.length];

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Mensagens</div>
          <div className="page-desc">Comunicação com leads e clientes.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openCompose}><Icon.plus /> Nova mensagem</button>
        </div>
      </div>

      <div className="card" style={{ padding: 0, display: 'grid', gridTemplateColumns: '300px 1fr', minHeight: '60vh', overflow: 'hidden' }}>
        <div style={{ borderRight: '1px solid var(--border)', overflowY: 'auto' }}>
          {loading ? <SkeletonRows rows={8} /> : convs.length === 0 ? (
            <EmptyState title="Nenhuma conversa" desc="Crie uma nova mensagem." icon="chat" />
          ) : convs.map((c) => (
            <div key={c.id} className={`conv-item ${convId === c.id ? 'active' : ''} ${c.unread ? 'unread' : ''}`} onClick={() => setConvId(c.id)}>
              <div className="row" style={{ gap: 10 }}>
                <Avatar name={c.person} color={colorFor(c.person)} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row-between">
                    <b style={{ fontSize: 13 }}>{c.person}</b>
                    <span className="tiny muted">{c.last_at ? fmtDate(c.last_at) : ''}</span>
                  </div>
                  <div className="tiny muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.last_message || 'Iniciar conversa'}</div>
                  {c.unread > 0 && <span className="badge-dot" style={{ background: 'var(--danger)', color: '#fff', fontSize: 10, padding: '1px 6px', borderRadius: 10, marginTop: 3, display: 'inline-block' }}>{c.unread}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {active ? (
            <>
              <div className="row-between" style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                <div className="row" style={{ gap: 10 }}>
                  <Avatar name={active.person} color={colorFor(active.person)} size={34} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{active.person}</div>
                    <div className="tiny muted">{active.channel || 'whatsapp'}</div>
                  </div>
                </div>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px', background: 'var(--bg-soft)' }}>
                {(active.messages || []).map((m) => (
                  <div key={m.id} className={`bubble ${m.direction === 'inbound' ? 'in' : 'out'}`}>
                    <div>{m.content || m.body}</div>
                    <div className="tiny" style={{ opacity: 0.7, marginTop: 4, fontSize: 10 }}>{fmtDate(m.sent_at)}</div>
                  </div>
                ))}
                {!active.messages?.length && <div className="muted small" style={{ textAlign: 'center', padding: 40 }}>Sem mensagens ainda.</div>}
                <div ref={endRef} />
              </div>
              <div className="row" style={{ padding: 12, borderTop: '1px solid var(--border)', gap: 10, background: 'var(--bg)' }}>
                <input className="input" placeholder="Digite sua mensagem..." value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
                <button className="btn btn-primary" onClick={send} disabled={sending || !body.trim()}><Icon.send /></button>
              </div>
            </>
          ) : (
            <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
              <EmptyState title="Selecione uma conversa" desc="Escolha uma conversa à esquerda ou inicie uma nova." icon="chat" />
            </div>
          )}
        </div>
      </div>

      <Modal open={composeOpen} onClose={() => setComposeOpen(false)} title="Nova mensagem" footer={
        <>
          <button className="btn btn-outline" onClick={() => setComposeOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={sendCompose}><Icon.send /> Enviar</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Canal">
            <select className="select" value={compose.channel} onChange={(e) => setCompose({ ...compose, channel: e.target.value })}>
              <option value="whatsapp">WhatsApp</option>
              <option value="email">E-mail</option>
              <option value="telefone">Telefone</option>
              <option value="instagram">Instagram</option>
            </select>
          </Field>
          <Field label="Cliente" required>
            <select className="select" value={compose.client_id} onChange={(e) => setCompose({ ...compose, client_id: e.target.value })}>
              <option value="">Selecione</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Mensagem" full required><textarea className="textarea" rows={4} value={compose.body} onChange={(e) => setCompose({ ...compose, body: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
