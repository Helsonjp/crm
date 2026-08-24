import { useEffect, useState } from 'react';
import { Drawer, Badge, ScoreRing, Field, Avatar, EmptyState, Loading } from './ui.jsx';
import { Icon } from './icons.jsx';
import { api } from '../api.js';
import { useToast } from './context.jsx';
import { fmtDateTime, fmtDate, timeAgo, initials } from '../format.js';
import { LEAD_STATUSES, LEAD_STATUS_MAP, CLIENT_TYPE_MAP, SOURCE_MAP, TASK_STATUS_MAP, VISIT_STATUS_MAP, PROPOSAL_STATUS_MAP, DOCUMENT_TYPES, ACTIVITY_KIND_MAP, CHANNEL_MAP, TASK_PRIORITY_MAP } from '../constants.js';

const ACT_ICONS = { criado: 'sparkles', atualizado: 'refresh', status: 'arrowsUpDown', visita: 'calendar', proposta: 'briefcase', tarefa: 'checkCircle', documento: 'file', mensagem: 'mail', comentario: 'pencil' };
const ACT_COLORS = { criado: '#6366f1', atualizado: '#0ea5e9', status: '#f97316', visita: '#8b5cf6', proposta: '#f59e0b', tarefa: '#10b981', documento: '#64748b', mensagem: '#0ea5e9', comentario: '#64748b' };

export default function ClientDrawer({ clientId, onClose, onSaved }) {
  const [client, setClient] = useState(null);
  const [rel, setRel] = useState(null);
  const [tab, setTab] = useState('overview');
  const [note, setNote] = useState('');
  const [msgText, setMsgText] = useState('');
  const [msgChannel, setMsgChannel] = useState('whatsapp');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    setClient(null);
    setRel(null);
    setTab('overview');
    try {
      const c = await api.get(`/clients/${clientId}`);
      setClient(c);
      try {
        const r = await api.get(`/clients/${clientId}/related`);
        setRel(r);
      } catch {
        setRel(null);
      }
    } catch (e) {
      setLoadError(e.message || 'Erro ao carregar lead');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (clientId) load();
  }, [clientId]);

  if (!clientId) return null;

  if (!client) {
    return (
      <Drawer open onClose={onClose} title="Lead">
        {loading ? <Loading /> : loadError ? (
          <div className="empty">
            <Icon.alert />
            <b>Não foi possível carregar o lead</b>
            <p>{loadError}</p>
            <button className="btn btn-primary btn-sm" onClick={load}><Icon.refresh /> Tentar novamente</button>
          </div>
        ) : null}
      </Drawer>
    );
  }

  const changeStatus = async (status) => {
    await api.patch(`/clients/${client.id}`, { status });
    const updated = await api.get(`/clients/${client.id}`);
    setClient(updated);
    const r = await api.get(`/clients/${client.id}/related`);
    setRel(r);
    if (onSaved) onSaved();
    toast.success('Status atualizado');
  };

  const addNote = async () => {
    if (!note.trim()) return;
    setSaving(true);
    await api.put(`/clients/${client.id}`, { note: note.trim() });
    setNote('');
    const r = await api.get(`/clients/${client.id}/related`);
    setRel(r);
    setSaving(false);
    toast.success('Anotação adicionada');
  };

  const sendMsg = async () => {
    if (!msgText.trim()) return;
    setSaving(true);
    await api.post('/messages', { client_id: client.id, channel: msgChannel, direction: 'outbound', content: msgText.trim() });
    setMsgText('');
    const r = await api.get(`/clients/${client.id}/related`);
    setRel(r);
    setSaving(false);
    toast.success(`Mensagem enviada via ${CHANNEL_MAP[msgChannel]?.label || msgChannel}`);
  };

  const addTask = async (title) => {
    if (!title) return;
    await api.post('/tasks', { title, client_id: client.id, due_date: new Date().toISOString().slice(0, 10), priority: 'media', status: 'pendente', category: 'seguimento' });
    const r = await api.get(`/clients/${client.id}/related`);
    setRel(r);
    toast.success('Tarefa criada');
  };

  const statusBadge = () => {
    const s = LEAD_STATUS_MAP[client.status] || { label: client.status, color: '#64748b' };
    return <Badge label={s.label} color={s.color} dot />;
  };

  const tabs = [
    { value: 'overview', label: 'Visão geral' },
    { value: 'activities', label: `Atividades (${rel?.activities?.length || 0})` },
    { value: 'messages', label: `Mensagens (${rel?.messages?.length || 0})` },
    { value: 'tasks', label: `Tarefas (${rel?.tasks?.length || 0})` },
    { value: 'visits', label: `Visitas (${rel?.visits?.length || 0})` },
    { value: 'proposals', label: `Propostas (${rel?.proposals?.length || 0})` },
    { value: 'docs', label: `Documentos (${rel?.documents?.length || 0})` },
  ];

  return (
    <Drawer open onClose={onClose} title={`Lead #${client.id}`} width={560}>
      {/* Header */}
      <div className="detail-head">
        <div className="avatar-lg" style={{ background: client.color || 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>{initials(client.name)}</div>
        <div className="grow">
          <h2 style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
            {client.name} {statusBadge()}
          </h2>
          <div className="small muted">{CLIENT_TYPE_MAP[client.type]?.label || client.type} · Origem: {SOURCE_MAP[client.source]?.label || client.source || '—'}</div>
        </div>
        <ScoreRing value={client.score} />
      </div>

      <div className="contact-chips mb-3">
        {client.phone && <span className="pill" style={{ background: 'var(--surface-2)' }}><Icon.phone /> {client.phone}</span>}
        {client.whatsapp && <span className="pill" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}><Icon.whatsapp /> {client.whatsapp}</span>}
        {client.email && <span className="pill" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}><Icon.mail /> {client.email}</span>}
      </div>

      {/* Pipeline stages quick change */}
      <div className="row flex-wrap mb-3" style={{ gap: 6 }}>
        {LEAD_STATUSES.map((s) => (
          <button key={s.value} className={`pill ${client.status === s.value ? 'active' : ''}`}
            style={client.status === s.value ? { background: s.color, color: '#fff' } : { background: 'var(--surface-2)', color: 'var(--text-2)', cursor: 'pointer' }}
            onClick={() => client.status !== s.value && changeStatus(s.value)}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="tabs">
        {tabs.map((t) => <button key={t.value} className={`tab ${tab === t.value ? 'active' : ''}`} onClick={() => setTab(t.value)}>{t.label}</button>)}
      </div>

      {tab === 'overview' && (
        <div>
          <div className="grid grid-2">
            <div className="card card-pad">
              <b className="small strong">Perfil de compra</b>
              <div className="mt-2" style={{ display: 'grid', gap: 8 }}>
                <Row label="Tipo" value={CLIENT_TYPE_MAP[client.type]?.label || client.type} />
                <Row label="Interesse" value={client.interest_type ? capitalize(client.interest_type) : '—'} />
                <Row label="Região" value={client.region || '—'} />
                <Row label="Orçamento" value={client.budget_min ? `R$ ${fmtNum(client.budget_min)} – R$ ${fmtNum(client.budget_max)}` : '—'} />
                <Row label="Responsável" value={client.assigned_name || 'Não atribuído'} />
              </div>
            </div>
            <div className="card card-pad">
              <b className="small strong">Informações</b>
              <div className="mt-2" style={{ display: 'grid', gap: 8 }}>
                <Row label="Último contato" value={client.last_contact_at ? fmtDateTime(client.last_contact_at) : 'Nunca'} />
                <Row label="Criado em" value={fmtDate(client.created_at)} />
                <Row label="Score" value={`${client.score}/100`} />
                <Row label="Empresa" value={client.company || '—'} />
              </div>
            </div>
          </div>
          {client.notes && <div className="card card-pad mt-3"><b className="small strong">Observações</b><p className="mt-1 small" style={{ color: 'var(--text-2)' }}>{client.notes}</p></div>}
          <div className="card card-pad mt-3">
            <b className="small strong">Nova anotação</b>
            <div className="mt-2" style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
              <textarea className="textarea" placeholder="Adicionar observação, contexto da conversa..." value={note} onChange={(e) => setNote(e.target.value)} />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary btn-sm" onClick={addNote} disabled={saving || !note.trim()}><Icon.pencil /> Salvar anotação</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'activities' && (
        <div className="act-list">
          {(rel?.activities || []).map((a, i) => {
            const meta = ACTIVITY_KIND_MAP[a.kind] || { label: a.kind, color: '#64748b' };
            const IconC = Icon[ACT_ICONS[a.kind]] || Icon.sparkles;
            const isLast = i === (rel.activities.length - 1);
            return (
              <div className="act-item" key={a.id}>
                <div className="act-rail">
                  <div className="act-ic" style={{ background: meta.color + '1f', color: meta.color }}><IconC /></div>
                  {!isLast && <div className="act-line" />}
                </div>
                <div className="act-body">
                  <p>{a.description}</p>
                  <time>{timeAgo(a.created_at)}{a.user_name ? ` · ${a.user_name}` : ''}</time>
                </div>
              </div>
            );
          })}
          {(!rel?.activities || rel.activities.length === 0) && <EmptyState title="Sem atividades" desc="As interações aparecerão aqui" />}
        </div>
      )}

      {tab === 'messages' && (
        <div>
          <div className="card card-pad" style={{ maxHeight: 340, overflowY: 'auto' }}>
            {(rel?.messages || []).map((m) => (
              <div key={m.id} className={`chat-item ${m.direction}`}>
                {m.direction === 'inbound' && <Avatar name={client.name} color="#6366f1" size={30} fontSize={11} />}
                <div className="bubble">
                  <div>{m.content}</div>
                  <div className="meta">
                    {m.direction === 'outbound' ? `Enviado por ${m.user_name || 'você'}` : `Recebido de ${client.name}`} · {fmtDateTime(m.sent_at)} · {CHANNEL_MAP[m.channel]?.label || m.channel}
                  </div>
                </div>
              </div>
            ))}
            {(!rel?.messages || rel.messages.length === 0) && <EmptyState title="Sem mensagens" />}
          </div>
          <div className="card card-pad mt-3">
            <b className="small strong">Enviar mensagem</b>
            <div className="mt-2" style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
              <div className="row">
                <select className="select" style={{ width: 140 }} value={msgChannel} onChange={(e) => setMsgChannel(e.target.value)}>
                  {Object.entries(CHANNEL_MAP).filter(([k]) => !['outro', 'imprensa', 'google', 'portal', 'facebook'].includes(k)).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <input className="input grow" placeholder="Escreva a mensagem..." value={msgText} onChange={(e) => setMsgText(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary btn-sm" onClick={sendMsg} disabled={saving || !msgText.trim()}><Icon.send /> Enviar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div>
          <div className="row-between mb-2">
            <b className="small strong">Tarefas do lead</b>
            <button className="btn btn-outline btn-sm" onClick={() => addTask(prompt('Título da nova tarefa:', 'Seguir contato com o lead'))}><Icon.plus /> Nova tarefa</button>
          </div>
          {(rel?.tasks || []).map((t) => {
            const st = TASK_STATUS_MAP[t.status] || { label: t.status, color: '#64748b' };
            const pr = TASK_PRIORITY_MAP[t.priority] || { label: t.priority, color: '#64748b' };
            return (
              <div key={t.id} className="list-item">
                <div className="list-ic" style={{ background: st.color + '1f', color: st.color }}><Icon.checkCircle /></div>
                <div className="list-main"><b>{t.title}</b><span>{t.due_date ? fmtDate(t.due_date) : 'Sem prazo'} · {pr.label}</span></div>
                <Badge label={st.label} color={st.color} />
              </div>
            );
          })}
          {(!rel?.tasks || rel.tasks.length === 0) && <EmptyState title="Sem tarefas" />}
        </div>
      )}

      {tab === 'visits' && (
        <div>
          {(rel?.visits || []).map((v) => {
            const st = VISIT_STATUS_MAP[v.status] || { label: v.status, color: '#64748b' };
            return (
              <div key={v.id} className="list-item">
                <div className="list-ic" style={{ background: 'var(--violet-soft)', color: 'var(--violet)' }}><Icon.calendar /></div>
                <div className="list-main"><b>{v.property_id ? `Visita ao imóvel #${v.property_id}` : 'Visita'}</b><span>{fmtDateTime(v.scheduled_at)} · {v.duration_min} min · {v.type === 'virtual' ? 'Virtual' : 'Presencial'}</span>{v.feedback && <div className="small muted mt-1">{v.feedback}</div>}</div>
                <Badge label={st.label} color={st.color} />
              </div>
            );
          })}
          {(!rel?.visits || rel.visits.length === 0) && <EmptyState title="Sem visitas" />}
        </div>
      )}

      {tab === 'proposals' && (
        <div>
          {(rel?.proposals || []).map((p) => {
            const st = PROPOSAL_STATUS_MAP[p.status] || { label: p.status, color: '#64748b' };
            const value = p.kind === 'locacao' ? `R$ ${fmtNum(p.monthly_rent)}/mês` : `R$ ${fmtNum(p.amount)}`;
            return (
              <div key={p.id} className="list-item">
                <div className="list-ic" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}><Icon.briefcase /></div>
                <div className="list-main"><b>{p.kind === 'locacao' ? 'Proposta de locação' : 'Proposta de compra'} · {value}</b><span>{p.property_id ? `Imóvel #${p.property_id}` : ''} {p.valid_until ? `· Válida até ${fmtDate(p.valid_until)}` : ''}</span></div>
                <Badge label={st.label} color={st.color} />
              </div>
            );
          })}
          {(!rel?.proposals || rel.proposals.length === 0) && <EmptyState title="Sem propostas" />}
        </div>
      )}

      {tab === 'docs' && (
        <div>
          {(rel?.documents || []).map((d) => {
            const k = DOCUMENT_TYPES.find((x) => x.value === d.kind);
            return (
              <div key={d.id} className="list-item">
                <div className="list-ic" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}><Icon.file /></div>
                <div className="list-main"><b>{d.name}</b><span>{k?.label || d.kind} · {fmtDate(d.created_at)}</span></div>
                {d.file_path && <a className="mini-btn" href={d.file_path} target="_blank" rel="noreferrer" title="Abrir"><Icon.eye /></a>}
              </div>
            );
          })}
          {(!rel?.documents || rel.documents.length === 0) && <EmptyState title="Sem documentos" />}
        </div>
      )}
    </Drawer>
  );
}

function Row({ label, value }) {
  return (
    <div className="row-between" style={{ fontSize: 13 }}>
      <span className="muted">{label}</span>
      <b style={{ fontWeight: 600, textAlign: 'right' }}>{value}</b>
    </div>
  );
}

function fmtNum(v) {
  return Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
}

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
