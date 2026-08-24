import { useState, useEffect, useMemo } from 'react';
import { api, buildQuery } from '../api.js';
import { useAsyncData, useToast } from '../components/context.jsx';
import { Modal, Field, Badge, BadgeFromMap, EmptyState, Pagination, SkeletonRows } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { VISIT_STATUSES, VISIT_STATUS_MAP, VISIT_RESULTS } from '../constants.js';
import { fmtDateTime, fmtDate } from '../format.js';

const EMPTY = { client_id: '', property_id: '', scheduled_at: '', duration_min: 30, type: 'presencial', status: 'agendada', notes: '' };

export default function Visits({ qs }) {
  const [filters, setFilters] = useState({ status: '', type: '', scope: 'upcoming' });
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useAsyncData(() => api.visits(buildQuery({ ...filters, page, limit: 12 })), [filters, page]);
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

  const apply = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  const openNew = () => { setForm({ ...EMPTY, scheduled_at: new Date(Date.now() + 86400000).toISOString().slice(0, 10) + 'T10:00' }); setEditing(null); setFormOpen(true); };
  const openEdit = (v) => {
    setEditing(v);
    setForm({ ...EMPTY, ...v, client_id: v.client_id, property_id: v.property_id, scheduled_at: v.scheduled_at ? v.scheduled_at.slice(0, 16) : '' });
    setFormOpen(true);
  };

  const save = async () => {
    if (!form.client_id || !form.property_id || !form.scheduled_at) return toast.error('Preencha cliente, imóvel e data');
    setSaving(true);
    try {
      const payload = { ...form, client_id: Number(form.client_id), property_id: Number(form.property_id), duration_min: Number(form.duration_min), scheduled_at: new Date(form.scheduled_at).toISOString() };
      if (editing) await api.put(`/visits/${editing.id}`, payload);
      else await api.post('/visits', payload);
      toast.success(editing ? 'Visita atualizada' : 'Visita agendada');
      setFormOpen(false);
      reload();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const setStatus = async (v, status) => {
    await api.patch(`/visits/${v.id}`, { status });
    toast.success(`Status: ${VISIT_STATUS_MAP[status]?.label}`);
    reload();
  };

  const remove = async (v) => {
    if (!window.confirm('Excluir esta visita?')) return;
    try { await api.del(`/visits/${v.id}`); toast.success('Visita excluída'); reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Visitas</div>
          <div className="page-desc">Agende e acompanhe visitas a imóveis.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Agendar visita</button>
        </div>
      </div>

      <div className="filter-bar">
        <select className="select" value={filters.scope} onChange={(e) => apply('scope', e.target.value)}>
          <option value="upcoming">Próximas</option>
          <option value="">Todas</option>
          <option value="past">Realizadas</option>
        </select>
        <select className="select" value={filters.status} onChange={(e) => apply('status', e.target.value)}>
          <option value="">Todos os status</option>
          {VISIT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.type} onChange={(e) => apply('type', e.target.value)}>
          <option value="">Presencial / Virtual</option>
          <option value="presencial">Presencial</option>
          <option value="virtual">Virtual</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <SkeletonRows rows={6} /> : (
            <table className="table">
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Cliente</th>
                  <th>Imóvel</th>
                  <th>Tipo</th>
                  <th>Duração</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data || []).map((v) => (
                  <tr key={v.id}>
                    <td><div className="cell-main">{fmtDateTime(v.scheduled_at)}</div><div className="cell-sub">{fmtDate(v.scheduled_at)}</div></td>
                    <td><span className="cell-main">{v.client_name}</span></td>
                    <td><span className="small" style={{ color: 'var(--text-2)' }}>{v.property_title || `Imóvel #${v.property_id}`}</span><div className="cell-sub">{v.property_neighborhood} · {v.property_city}</div></td>
                    <td><Badge label={v.type === 'virtual' ? 'Virtual' : 'Presencial'} color={v.type === 'virtual' ? 'var(--violet)' : 'var(--info)'} /></td>
                    <td><span className="small muted">{v.duration_min} min</span></td>
                    <td><BadgeFromMap value={v.status} map={VISIT_STATUS_MAP} /></td>
                    <td>
                      <div className="table-actions">
                        {v.status === 'agendada' && <button className="btn btn-ghost btn-sm" onClick={() => setStatus(v, 'confirmada')}>Confirmar</button>}
                        {['agendada', 'confirmada'].includes(v.status) && <button className="btn btn-success btn-sm" onClick={() => setStatus(v, 'realizada')}>Realizar</button>}
                        <button className="mini-btn" onClick={() => openEdit(v)}><Icon.pencil /></button>
                        <button className="mini-btn danger" onClick={() => remove(v)}><Icon.trash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && !data?.data?.length && <EmptyState title="Nenhuma visita" desc="Agende a primeira visita." icon="calendar" />}
        {data && data.total > 12 && <Pagination page={page} total={data.total} limit={12} onChange={setPage} />}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar visita' : 'Agendar visita'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Cliente" required>
            <select className="select" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Selecione</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Imóvel" required>
            <select className="select" value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })}>
              <option value="">Selecione</option>
              {props.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </Field>
          <Field label="Data e hora" required><input className="input" type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} /></Field>
          <Field label="Duração (min)"><input className="input" type="number" value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: e.target.value })} /></Field>
          <Field label="Tipo">
            <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="presencial">Presencial</option>
              <option value="virtual">Virtual</option>
            </select>
          </Field>
          <Field label="Status">
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {VISIT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Resultado" full>
            <select className="select" value={form.result || ''} onChange={(e) => setForm({ ...form, result: e.target.value || null })}>
              <option value="">Sem resultado</option>
              {VISIT_RESULTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Observações" full><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
