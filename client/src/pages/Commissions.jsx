import { useState } from 'react';
import { api, buildQuery } from '../api.js';
import { useAsyncData, useToast, useApp } from '../components/context.jsx';
import { Modal, Field, Badge, BadgeFromMap, EmptyState, SkeletonRows, StatCard, Avatar } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { COMMISSION_STATUSES, COMMISSION_STATUS_MAP } from '../constants.js';
import { fmtMoney, fmtDate } from '../format.js';

const EMPTY = { deal_type: 'venda', client_id: '', property_id: '', user_id: '', amount: '', rate: '', status: 'a_receber', scheduled_payment_date: '', notes: '' };

export default function Commissions({ qs }) {
  const [filters, setFilters] = useState({ status: '', deal_type: '' });
  const { data, loading, reload } = useAsyncData(() => api.commissions(buildQuery(filters)), [filters]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const { users } = useApp();
  const clientsData = useAsyncData(() => api.clients('?limit=200'));
  const clients = clientsData.data?.data || [];

  const toReceive = (data?.data || []).filter((c) => c.status === 'a_receber').reduce((s, c) => s + c.amount, 0);
  const received = (data?.data || []).filter((c) => c.status === 'recebida').reduce((s, c) => s + c.amount, 0);

  const openNew = () => { setForm({ ...EMPTY, scheduled_payment_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) }); setEditing(null); setFormOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...EMPTY, ...c, client_id: c.client_id ?? '', property_id: c.property_id ?? '', user_id: c.user_id ?? '', rate: c.rate ?? '' }); setFormOpen(true); };

  const save = async () => {
    if (!form.amount) return toast.error('Valor é obrigatório');
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount), rate: form.rate === '' ? null : Number(form.rate), client_id: form.client_id === '' ? null : Number(form.client_id), property_id: form.property_id === '' ? null : Number(form.property_id), user_id: form.user_id === '' ? null : Number(form.user_id), scheduled_payment_date: form.scheduled_payment_date || null };
      if (editing) await api.put(`/commissions/${editing.id}`, payload);
      else await api.post('/commissions', payload);
      toast.success(editing ? 'Comissão atualizada' : 'Comissão registrada');
      setFormOpen(false);
      reload();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const setStatus = async (c, status) => {
    await api.patch(`/commissions/${c.id}`, { status });
    toast.success(status === 'recebida' ? 'Comissão recebida!' : 'Status atualizado');
    reload();
  };

  const remove = async (c) => {
    if (!window.confirm('Excluir esta comissão?')) return;
    try { await api.del(`/commissions/${c.id}`); toast.success('Comissão excluída'); reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Comissões</div>
          <div className="page-desc">Controle o faturamento e recebimento das comissões.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Nova comissão</button>
        </div>
      </div>

      <div className="grid grid-3 mb-4">
        <StatCard label="A receber" value={fmtMoney(toReceive)} icon={<Icon.wallet />} color="var(--warning)" sub={`${(data?.data || []).filter((c) => c.status === 'a_receber').length} comissões pendentes`} />
        <StatCard label="Recebido" value={fmtMoney(received)} icon={<Icon.checkCircle />} color="var(--success)" />
        <StatCard label="Total previsto" value={fmtMoney(toReceive + received)} icon={<Icon.dollar />} color="var(--primary)" />
      </div>

      <div className="filter-bar">
        <select className="select" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">Todos os status</option>
          {COMMISSION_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.deal_type} onChange={(e) => setFilters((f) => ({ ...f, deal_type: e.target.value }))}>
          <option value="">Venda / Locação</option>
          <option value="venda">Venda</option>
          <option value="locacao">Locação</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <SkeletonRows rows={6} /> : (
            <table className="table">
              <thead>
                <tr>
                  <th>Corretor</th>
                  <th>Negócio</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Taxa</th>
                  <th>Previsão</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data || []).map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="row">
                        <Avatar name={c.user_name || '—'} color={c.user_color || '#6366f1'} size={30} fontSize={11} />
                        <span className="cell-main">{c.user_name || 'Não atribuída'}</span>
                      </div>
                    </td>
                    <td><div className="cell-main">{c.client_name || '—'}</div><div className="cell-sub">{c.property_title || ''}</div></td>
                    <td><Badge label={c.deal_type === 'locacao' ? 'Locação' : 'Venda'} color={c.deal_type === 'locacao' ? 'var(--violet)' : 'var(--primary)'} /></td>
                    <td><b style={{ color: 'var(--primary)' }}>{fmtMoney(c.amount)}</b></td>
                    <td><span className="small muted">{c.rate ? `${c.rate}%` : '—'}</span></td>
                    <td><span className="small muted">{c.scheduled_payment_date ? fmtDate(c.scheduled_payment_date) : '—'}</span></td>
                    <td><BadgeFromMap value={c.status} map={COMMISSION_STATUS_MAP} /></td>
                    <td>
                      <div className="table-actions">
                        {c.status === 'a_receber' && <button className="btn btn-success btn-sm" onClick={() => setStatus(c, 'recebida')}>Receber</button>}
                        <button className="mini-btn" onClick={() => openEdit(c)}><Icon.pencil /></button>
                        <button className="mini-btn danger" onClick={() => remove(c)}><Icon.trash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && !data?.data?.length && <EmptyState title="Nenhuma comissão" desc="Registre a primeira comissão." icon="wallet" />}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar comissão' : 'Nova comissão'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Tipo">
            <select className="select" value={form.deal_type} onChange={(e) => setForm({ ...form, deal_type: e.target.value })}>
              <option value="venda">Venda</option>
              <option value="locacao">Locação</option>
            </select>
          </Field>
          <Field label="Corretor">
            <select className="select" value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })}>
              <option value="">Selecione</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Cliente" full>
            <select className="select" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Selecione</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Valor (R$)" required><input className="input" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
          <Field label="Taxa (%)"><input className="input" type="number" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></Field>
          <Field label="Previsão de pagamento"><input className="input" type="date" value={form.scheduled_payment_date} onChange={(e) => setForm({ ...form, scheduled_payment_date: e.target.value })} /></Field>
          <Field label="Status">
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {COMMISSION_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Observações" full><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
