import { useState } from 'react';
import { api, buildQuery } from '../api.js';
import { useAsyncData, useToast } from '../components/context.jsx';
import { Modal, Field, Badge, BadgeFromMap, EmptyState, SkeletonRows, StatCard } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { CAMPAIGN_STATUSES, CAMPAIGN_STATUS_MAP, CHANNELS, CHANNEL_MAP, AUDIENCES } from '../constants.js';
import { fmtMoney, fmtDate, fmtDateTime } from '../format.js';

const CHANNEL_ICONS = { email: 'mail', whatsapp: 'whatsapp', instagram: 'instagram', facebook: 'facebook', google: 'search', telefone: 'phone', portal: 'globe', imprensa: 'megaphone', outro: 'megaphone' };
const CHANNEL_COLORS = { email: '#0ea5e9', whatsapp: '#10b981', instagram: '#d946ef', facebook: '#2563eb', google: '#f97316', telefone: '#64748b', portal: '#8b5cf6', imprensa: '#6366f1', outro: '#94a3b8' };

const EMPTY = { name: '', channel: 'email', audience: 'geral', subject: '', content: '', status: 'rascunho', scheduled_at: '', budget: '', cost: '', notes: '' };

export default function Marketing({ qs }) {
  const [filters, setFilters] = useState({ status: '', channel: '' });
  const { data, loading, reload } = useAsyncData(() => api.campaigns(buildQuery(filters)), [filters]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState(null);
  const toast = useToast();

  const totalSpent = (data?.data || []).reduce((s, c) => s + (c.cost || 0), 0);
  const totalLeads = (data?.data || []).reduce((s, c) => s + (c.leads_contacted || 0), 0);
  const totalConverted = (data?.data || []).reduce((s, c) => s + (c.leads_converted || 0), 0);

  const openNew = () => { setForm({ ...EMPTY, scheduled_at: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16) }); setEditing(null); setFormOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...EMPTY, ...c, budget: c.budget ?? '', cost: c.cost ?? '', scheduled_at: c.scheduled_at ? c.scheduled_at.slice(0, 16) : '' }); setFormOpen(true); };

  const save = async () => {
    if (!form.name.trim()) return toast.error('Nome é obrigatório');
    setSaving(true);
    try {
      const payload = { ...form, budget: form.budget === '' ? null : Number(form.budget), cost: form.cost === '' ? null : Number(form.cost), scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null };
      if (editing) await api.put(`/campaigns/${editing.id}`, payload);
      else await api.post('/campaigns', payload);
      toast.success(editing ? 'Campanha atualizada' : 'Campanha criada');
      setFormOpen(false);
      reload();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const send = async (c) => {
    if (!window.confirm(`Enviar a campanha "${c.name}" agora? O sistema registrará os contatos alcançados.`)) return;
    try {
      await api.patch(`/campaigns/${c.id}`, { status: 'enviada' });
      toast.success('Campanha enviada!');
      reload();
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Excluir a campanha "${c.name}"?`)) return;
    try { await api.del(`/campaigns/${c.id}`); toast.success('Campanha excluída'); reload(); } catch (e) { toast.error(e.message); }
  };

  const convRate = (c) => c.leads_contacted ? Math.round((c.leads_converted / c.leads_contacted) * 1000) / 10 : 0;
  const cpl = (c) => c.leads_contacted && c.cost ? c.cost / c.leads_contacted : null;

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Marketing</div>
          <div className="page-desc">Campanhas de captação e relacionamento com a base.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Nova campanha</button>
        </div>
      </div>

      <div className="grid grid-4 mb-4">
        <StatCard label="Investido" value={fmtMoney(totalSpent)} icon={<Icon.dollar />} color="var(--warning)" />
        <StatCard label="Leads alcançados" value={totalLeads} icon={<Icon.users />} color="var(--primary)" />
        <StatCard label="Leads convertidos" value={totalConverted} icon={<Icon.checkCircle />} color="var(--success)" />
        <StatCard label="Conversão média" value={`${totalLeads ? Math.round((totalConverted / totalLeads) * 1000) / 10 : 0}%`} icon={<Icon.trendUp />} color="var(--violet)" />
      </div>

      <div className="filter-bar">
        <select className="select" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">Todos os status</option>
          {CAMPAIGN_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.channel} onChange={(e) => setFilters((f) => ({ ...f, channel: e.target.value }))}>
          <option value="">Todos os canais</option>
          {CHANNELS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {loading ? <SkeletonRows rows={6} /> : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))' }}>
          {(data?.data || []).map((c) => {
            const Ico = Icon[CHANNEL_ICONS[c.channel]] || Icon.megaphone;
            const channelColor = CHANNEL_COLORS[c.channel] || '#6366f1';
            return (
              <div key={c.id} className="card" style={{ padding: 18 }}>
                <div className="row-between mb-2">
                  <div className="row">
                    <div className="list-ic" style={{ background: channelColor + '1f', color: channelColor }}><Ico /></div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{c.name}</div>
                      <div className="tiny muted">{CHANNEL_MAP[c.channel]?.label || c.channel} · {AUDIENCES.find((a) => a.value === c.audience)?.label || c.audience}</div>
                    </div>
                  </div>
                  <BadgeFromMap value={c.status} map={CAMPAIGN_STATUS_MAP} />
                </div>
                {c.subject && <div className="small" style={{ color: 'var(--text-2)' }}><b className="muted">Assunto:</b> {c.subject}</div>}
                {c.notes && <div className="small muted mt-1">{c.notes}</div>}
                {c.sent_at && <div className="tiny muted mt-2">Enviada em {fmtDateTime(c.sent_at)}</div>}
                {c.scheduled_at && c.status === 'agendada' && <div className="tiny muted mt-2">Agendada para {fmtDateTime(c.scheduled_at)}</div>}
                <div className="row mt-3" style={{ gap: 14, flexWrap: 'wrap' }}>
                  <Metric label="Contatados" value={c.leads_contacted} />
                  <Metric label="Conversões" value={c.leads_converted} />
                  <Metric label="Conversão" value={`${convRate(c)}%`} />
                  <Metric label="CPL" value={cpl(c) ? fmtMoney(cpl(c), 2) : '—'} />
                </div>
                <div className="row-between mt-3">
                  <span className="small muted">Custo: {fmtMoney(c.cost)} · Budget: {fmtMoney(c.budget)}</span>
                  <div className="row">
                    {['rascunho', 'agendada'].includes(c.status) && <button className="btn btn-success btn-sm" onClick={() => send(c)}><Icon.send /> Enviar</button>}
                    <button className="mini-btn" onClick={() => openEdit(c)}><Icon.pencil /></button>
                    <button className="mini-btn danger" onClick={() => remove(c)}><Icon.trash /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!loading && !data?.data?.length && <div className="card"><EmptyState title="Nenhuma campanha" desc="Crie sua primeira campanha." icon="megaphone" /></div>}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar campanha' : 'Nova campanha'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Nome da campanha" full required><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Canal">
            <select className="select" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
              {CHANNELS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Público-alvo">
            <select className="select" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
              {AUDIENCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {CAMPAIGN_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Assunto" full><input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field>
          <Field label="Conteúdo" full><textarea className="textarea" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>
          <Field label="Agendamento"><input className="input" type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} /></Field>
          <Field label="Orçamento (R$)"><input className="input" type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></Field>
          <Field label="Custo (R$)"><input className="input" type="number" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></Field>
          <Field label="Observações" full><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div>
      <div className="strong" style={{ fontSize: 14 }}>{value}</div>
      <div className="tiny muted">{label}</div>
    </div>
  );
}
