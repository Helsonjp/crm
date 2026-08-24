import { useState, useEffect } from 'react';
import { api, buildQuery } from '../api.js';
import { useAsyncData, useToast } from '../components/context.jsx';
import { Modal, Field, Badge, BadgeFromMap, EmptyState, SkeletonRows, StatCard } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { LEASE_STATUSES, LEASE_STATUS_MAP } from '../constants.js';
import { fmtMoney, fmtDate } from '../format.js';

const EMPTY = { property_id: '', client_id: '', start_date: '', end_date: '', monthly_rent: '', condo_included: 0, security_deposit: '', payment_day: 10, status: 'pendente', auto_renew: 0, notes: '' };

export default function Leases({ qs }) {
  const [filters, setFilters] = useState({ status: '' });
  const { data, loading, reload } = useAsyncData(() => api.leases(buildQuery(filters)), [filters]);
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

  const activeIncome = (data?.data || []).filter((l) => l.status === 'ativa').reduce((s, l) => s + l.monthly_rent, 0);

  const openNew = () => { setForm({ ...EMPTY, start_date: new Date().toISOString().slice(0, 10) }); setEditing(null); setFormOpen(true); };
  const openEdit = (l) => { setEditing(l); setForm({ ...EMPTY, ...l, client_id: l.client_id, property_id: l.property_id, security_deposit: l.security_deposit ?? '', condo_included: l.condo_included ? 1 : 0, auto_renew: l.auto_renew ? 1 : 0 }); setFormOpen(true); };

  const save = async () => {
    if (!form.property_id || !form.client_id) return toast.error('Imóvel e locatário são obrigatórios');
    setSaving(true);
    try {
      const payload = { ...form, property_id: Number(form.property_id), client_id: Number(form.client_id), monthly_rent: Number(form.monthly_rent), security_deposit: form.security_deposit === '' ? null : Number(form.security_deposit), payment_day: Number(form.payment_day), condo_included: form.condo_included ? 1 : 0, auto_renew: form.auto_renew ? 1 : 0 };
      if (editing) await api.put(`/leases/${editing.id}`, payload);
      else await api.post('/leases', payload);
      toast.success(editing ? 'Locação atualizada' : 'Locação registrada');
      setFormOpen(false);
      reload();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const setStatus = async (l, status) => {
    await api.patch(`/leases/${l.id}`, { status });
    toast.success(`Locação: ${LEASE_STATUS_MAP[status]?.label}`);
    reload();
  };

  const remove = async (l) => {
    if (!window.confirm('Excluir esta locação?')) return;
    try { await api.del(`/leases/${l.id}`); toast.success('Locação excluída'); reload(); } catch (e) { toast.error(e.message); }
  };

  const monthDiff = (start, end) => {
    if (!start || !end) return null;
    const a = new Date(start), b = new Date(end);
    return Math.max(0, Math.round((b - a) / (30.44 * 86400000)));
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Locação</div>
          <div className="page-desc">Contratos de locação ativos e históricos.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Nova locação</button>
        </div>
      </div>

      <div className="grid grid-3 mb-4">
        <StatCard label="Contratos ativos" value={(data?.data || []).filter((l) => l.status === 'ativa').length} icon={<Icon.fileText />} color="var(--success)" />
        <StatCard label="Receita mensal" value={fmtMoney(activeIncome)} icon={<Icon.dollar />} color="var(--primary)" />
        <StatCard label="Total de contratos" value={data?.total || 0} icon={<Icon.briefcase />} color="var(--info)" />
      </div>

      <div className="filter-bar">
        <select className="select" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">Todos os status</option>
          {LEASE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <SkeletonRows rows={5} /> : (
            <table className="table">
              <thead>
                <tr>
                  <th>Imóvel</th>
                  <th>Locatário</th>
                  <th>Período</th>
                  <th>Aluguel</th>
                  <th>Pagamento</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data || []).map((l) => (
                  <tr key={l.id}>
                    <td><div className="cell-main">{l.property_title}</div><div className="cell-sub">{l.property_neighborhood} · {l.property_city}</div></td>
                    <td><span className="cell-main">{l.client_name}</span></td>
                    <td>
                      <div className="cell-main" style={{ fontSize: 12.5 }}>{fmtDate(l.start_date)} → {l.end_date ? fmtDate(l.end_date) : 'aberto'}</div>
                      {monthDiff(l.start_date, l.end_date) && <div className="cell-sub">{monthDiff(l.start_date, l.end_date)} meses</div>}
                    </td>
                    <td><b style={{ color: 'var(--primary)' }}>{fmtMoney(l.monthly_rent)}</b><div className="cell-sub">{l.condo_included ? 'condomínio incluso' : 'sem condomínio'}</div></td>
                    <td><span className="small muted">dia {l.payment_day}</span></td>
                    <td><BadgeFromMap value={l.status} map={LEASE_STATUS_MAP} /></td>
                    <td>
                      <div className="table-actions">
                        {l.status === 'ativa' && <button className="btn btn-ghost btn-sm" onClick={() => setStatus(l, 'encerrada')}>Encerrar</button>}
                        <button className="mini-btn" onClick={() => openEdit(l)}><Icon.pencil /></button>
                        <button className="mini-btn danger" onClick={() => remove(l)}><Icon.trash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && !data?.data?.length && <EmptyState title="Nenhuma locação" desc="Registre o primeiro contrato." icon="fileText" />}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar locação' : 'Nova locação'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Imóvel" required full>
            <select className="select" value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })}>
              <option value="">Selecione</option>
              {props.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </Field>
          <Field label="Locatário" required full>
            <select className="select" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Selecione</option>
              {clients.filter((c) => c.type === 'locatario' || c.type === 'comprador').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Início"><input className="input" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
          <Field label="Término"><input className="input" type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></Field>
          <Field label="Aluguel mensal (R$)" required><input className="input" type="number" value={form.monthly_rent} onChange={(e) => setForm({ ...form, monthly_rent: e.target.value })} /></Field>
          <Field label="Caução (R$)"><input className="input" type="number" value={form.security_deposit} onChange={(e) => setForm({ ...form, security_deposit: e.target.value })} /></Field>
          <Field label="Dia do pagamento"><input className="input" type="number" min="1" max="31" value={form.payment_day} onChange={(e) => setForm({ ...form, payment_day: e.target.value })} /></Field>
          <Field label="Status">
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {LEASE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <div className="checkbox-row form-full"><input type="checkbox" checked={!!form.condo_included} onChange={(e) => setForm({ ...form, condo_included: e.target.checked ? 1 : 0 })} /> Condomínio incluso no aluguel</div>
          <div className="checkbox-row form-full"><input type="checkbox" checked={!!form.auto_renew} onChange={(e) => setForm({ ...form, auto_renew: e.target.checked ? 1 : 0 })} /> Renovação automática</div>
          <Field label="Observações" full><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
