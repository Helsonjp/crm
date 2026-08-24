import { useState, useEffect } from 'react';
import { api, buildQuery } from '../api.js';
import { useAsyncData, useToast } from '../components/context.jsx';
import { Modal, Field, Badge, BadgeFromMap, EmptyState, SkeletonRows } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { PROPOSAL_STATUSES, PROPOSAL_STATUS_MAP } from '../constants.js';
import { fmtMoney, fmtDate } from '../format.js';

const EMPTY = { client_id: '', property_id: '', kind: 'compra', amount: '', monthly_rent: '', term_months: '', status: 'rascunho', valid_until: '', notes: '' };

export default function Proposals({ qs }) {
  const [filters, setFilters] = useState({ status: '', kind: '' });
  const { data, loading, reload } = useAsyncData(() => api.proposals(buildQuery(filters)), [filters]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const clientsData = useAsyncData(() => api.clients('?limit=200'));
  const propsData = useAsyncData(() => api.properties('?limit=200'));
  const clients = clientsData.data?.data || [];
  const props = propsData.data?.data || [];

  useEffect(() => {
    if (qs.get('new')) { setForm(EMPTY); setEditing(null); setFormOpen(true); }
  }, [qs]);

  const openNew = () => { setForm({ ...EMPTY }); setEditing(null); setFormOpen(true); };
  const openEdit = (p) => setEditing(p) || setForm({ ...EMPTY, ...p, client_id: p.client_id, property_id: p.property_id ?? '', amount: p.amount ?? '', monthly_rent: p.monthly_rent ?? '', term_months: p.term_months ?? '', valid_until: p.valid_until ?? '' }) || setFormOpen(true);

  const save = async () => {
    if (!form.client_id) return toast.error('Cliente é obrigatório');
    setSaving(true);
    try {
      const payload = {
        client_id: Number(form.client_id),
        property_id: form.property_id === '' ? null : Number(form.property_id),
        kind: form.kind, status: form.status, valid_until: form.valid_until || null, notes: form.notes || null,
        term_months: form.term_months === '' ? null : Number(form.term_months),
        amount: form.kind === 'compra' ? Number(form.amount || 0) : 0,
        monthly_rent: form.kind === 'locacao' ? Number(form.monthly_rent || 0) : null,
      };
      if (editing) await api.put(`/proposals/${editing.id}`, payload);
      else await api.post('/proposals', payload);
      toast.success(editing ? 'Proposta atualizada' : 'Proposta registrada');
      setFormOpen(false);
      reload();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const setStatus = async (p, status) => {
    await api.patch(`/proposals/${p.id}`, { status });
    toast.success(`Proposta: ${PROPOSAL_STATUS_MAP[status]?.label}`);
    reload();
  };

  const remove = async (p) => {
    if (!window.confirm('Excluir esta proposta?')) return;
    try { await api.del(`/proposals/${p.id}`); toast.success('Proposta excluída'); reload(); } catch (e) { toast.error(e.message); }
  };

  const valueOf = (p) => p.kind === 'locacao' ? fmtMoney(p.monthly_rent) + '/mês' : fmtMoney(p.amount);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Propostas</div>
          <div className="page-desc">Acompanhe todas as propostas enviadas e aceitas.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Nova proposta</button>
        </div>
      </div>

      <div className="filter-bar">
        <select className="select" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">Todos os status</option>
          {PROPOSAL_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.kind} onChange={(e) => setFilters((f) => ({ ...f, kind: e.target.value }))}>
          <option value="">Compra / Locação</option>
          <option value="compra">Compra</option>
          <option value="locacao">Locação</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <SkeletonRows rows={6} /> : (
            <table className="table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Imóvel</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th>Válida até</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data || []).map((p) => (
                  <tr key={p.id}>
                    <td><div className="cell-main">{p.client_name}</div><div className="cell-sub">Proposta #{p.id}</div></td>
                    <td><span className="small" style={{ color: 'var(--text-2)' }}>{p.property_title || '—'}</span></td>
                    <td><Badge label={p.kind === 'locacao' ? 'Locação' : 'Compra'} color={p.kind === 'locacao' ? 'var(--violet)' : 'var(--primary)'} /></td>
                    <td><b style={{ color: 'var(--primary)' }}>{valueOf(p)}</b>{p.counter_amount ? <div className="cell-sub">contraproposta: {fmtMoney(p.counter_amount)}</div> : null}</td>
                    <td><BadgeFromMap value={p.status} map={PROPOSAL_STATUS_MAP} /></td>
                    <td><span className="small muted">{p.valid_until ? fmtDate(p.valid_until) : '—'}</span></td>
                    <td>
                      <div className="table-actions">
                        {p.status === 'enviada' && <button className="btn btn-ghost btn-sm" onClick={() => setStatus(p, 'em_analise')}>Analisar</button>}
                        {['em_analise', 'enviada'].includes(p.status) && <button className="btn btn-success btn-sm" onClick={() => setStatus(p, 'aceita')}>Aceitar</button>}
                        <button className="mini-btn" onClick={() => openEdit(p)}><Icon.pencil /></button>
                        <button className="mini-btn danger" onClick={() => remove(p)}><Icon.trash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && !data?.data?.length && <EmptyState title="Nenhuma proposta" desc="Registre a primeira proposta." icon="briefcase" />}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar proposta' : 'Nova proposta'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Cliente" required full>
            <select className="select" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Selecione</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Imóvel" full>
            <select className="select" value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })}>
              <option value="">Selecione</option>
              {props.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </Field>
          <Field label="Tipo">
            <select className="select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              <option value="compra">Compra</option>
              <option value="locacao">Locação</option>
            </select>
          </Field>
          <Field label="Status">
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {PROPOSAL_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          {form.kind === 'compra' ? (
            <Field label="Valor da proposta (R$)" full><input className="input" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
          ) : (
            <>
              <Field label="Aluguel mensal (R$)"><input className="input" type="number" value={form.monthly_rent} onChange={(e) => setForm({ ...form, monthly_rent: e.target.value })} /></Field>
              <Field label="Prazo (meses)"><input className="input" type="number" value={form.term_months} onChange={(e) => setForm({ ...form, term_months: e.target.value })} /></Field>
            </>
          )}
          <Field label="Validade" full><input className="input" type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} /></Field>
          <Field label="Observações" full><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
