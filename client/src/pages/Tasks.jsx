import { useState, useEffect, useMemo } from 'react';
import { api, buildQuery } from '../api.js';
import { useAsyncData, useToast, useApp } from '../components/context.jsx';
import { Modal, Field, Badge, BadgeFromMap, EmptyState, Pagination, SkeletonRows } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { TASK_STATUSES, TASK_STATUS_MAP, TASK_PRIORITIES, TASK_PRIORITY_MAP, TASK_CATEGORIES } from '../constants.js';
import { fmtDate, relativeDay } from '../format.js';

const EMPTY = { title: '', description: '', due_date: '', due_time: '', priority: 'media', status: 'pendente', category: 'seguimento', client_id: '', assigned_to: '' };

export default function Tasks({ qs }) {
  const [filters, setFilters] = useState({ status: '', priority: '', category: '', assigned_to: '', q: '', scope: '' });
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useAsyncData(() => api.tasks(buildQuery({ ...filters, page, limit: 12 })), [filters, page]);
  const { users } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const clientsData = useAsyncData(() => api.clients('?limit=200'));
  const clients = clientsData.data?.data || [];

  useEffect(() => {
    if (qs.get('new')) { setForm(EMPTY); setEditing(null); setFormOpen(true); }
  }, [qs]);

  const apply = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  const openNew = () => { setForm({ ...EMPTY }); setEditing(null); setFormOpen(true); };
  const openEdit = (t) => { setEditing(t); setForm({ ...EMPTY, ...t, client_id: t.client_id ?? '', assigned_to: t.assigned_to ?? '' }); setFormOpen(true); };

  const save = async () => {
    if (!form.title.trim()) return toast.error('Título é obrigatório');
    setSaving(true);
    try {
      const payload = { ...form, client_id: form.client_id === '' ? null : Number(form.client_id), assigned_to: form.assigned_to === '' ? null : Number(form.assigned_to) };
      if (editing) await api.put(`/tasks/${editing.id}`, payload);
      else await api.post('/tasks', payload);
      toast.success(editing ? 'Tarefa atualizada' : 'Tarefa criada');
      setFormOpen(false);
      reload();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const toggleDone = async (t) => {
    const next = t.status === 'concluida' ? 'pendente' : 'concluida';
    await api.patch(`/tasks/${t.id}`, { status: next });
    toast.success(next === 'concluida' ? 'Tarefa concluída' : 'Tarefa reaberta');
    reload();
  };

  const remove = async (t) => {
    if (!window.confirm(`Excluir a tarefa "${t.title}"?`)) return;
    try { await api.del(`/tasks/${t.id}`); toast.success('Tarefa excluída'); reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Tarefas</div>
          <div className="page-desc">Organize seus compromissos e acompanhe a produtividade.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Nova tarefa</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Icon.search />
          <input className="input" placeholder="Buscar..." value={filters.q} onChange={(e) => apply('q', e.target.value)} />
        </div>
        <select className="select" value={filters.scope} onChange={(e) => apply('scope', e.target.value)}>
          <option value="">Todas</option>
          <option value="today">Para hoje</option>
          <option value="overdue">Atrasadas</option>
        </select>
        <select className="select" value={filters.status} onChange={(e) => apply('status', e.target.value)}>
          <option value="">Todos os status</option>
          {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.priority} onChange={(e) => apply('priority', e.target.value)}>
          <option value="">Todas prioridades</option>
          {TASK_PRIORITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.category} onChange={(e) => apply('category', e.target.value)}>
          <option value="">Todas categorias</option>
          {TASK_CATEGORIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.assigned_to} onChange={(e) => apply('assigned_to', e.target.value)}>
          <option value="">Todos</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <SkeletonRows rows={6} /> : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}></th>
                  <th>Tarefa</th>
                  <th>Prazo</th>
                  <th>Prioridade</th>
                  <th>Status</th>
                  <th>Categoria</th>
                  <th>Responsável</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data || []).map((t) => {
                  const rel = relativeDay(t.due_date);
                  return (
                    <tr key={t.id} style={t.status === 'concluida' ? { opacity: 0.6 } : {}}>
                      <td>
                        <button className={`mini-btn ${t.status === 'concluida' ? '' : ''}`} style={t.status === 'concluida' ? { color: 'var(--success)' } : { color: 'var(--text-3)' }} onClick={() => toggleDone(t)} title={t.status === 'concluida' ? 'Reabrir' : 'Concluir'}>
                          <Icon.checkCircle />
                        </button>
                      </td>
                      <td>
                        <div className="cell-main" style={t.status === 'concluida' ? { textDecoration: 'line-through' } : {}}>{t.title}</div>
                        {t.client_name && <div className="cell-sub">{t.client_name}</div>}
                      </td>
                      <td>
                        {t.due_date ? <><div className="cell-main" style={{ fontSize: 12.5 }}>{fmtDate(t.due_date)} {t.due_time ? `· ${t.due_time}` : ''}</div><div className={`cell-sub ${rel.cls}`}>{rel.label}</div></> : <span className="muted small">—</span>}
                      </td>
                      <td><BadgeFromMap value={t.priority} map={TASK_PRIORITY_MAP} /></td>
                      <td><BadgeFromMap value={t.status} map={TASK_STATUS_MAP} /></td>
                      <td><span className="small" style={{ color: 'var(--text-2)' }}>{TASK_CATEGORIES.find((c) => c.value === t.category)?.label || t.category}</span></td>
                      <td><span className="small" style={{ color: 'var(--text-2)' }}>{t.assigned_name || '—'}</span></td>
                      <td>
                        <div className="table-actions">
                          <button className="mini-btn" onClick={() => openEdit(t)}><Icon.pencil /></button>
                          <button className="mini-btn danger" onClick={() => remove(t)}><Icon.trash /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        {!loading && !data?.data?.length && <EmptyState title="Nenhuma tarefa" desc="Crie sua primeira tarefa para acompanhar." icon="checkCircle" />}
        {data && data.total > 12 && <Pagination page={page} total={data.total} limit={12} onChange={setPage} />}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar tarefa' : 'Nova tarefa'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Título" full required><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Data"><input className="input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></Field>
          <Field label="Horário"><input className="input" type="time" value={form.due_time} onChange={(e) => setForm({ ...form, due_time: e.target.value })} /></Field>
          <Field label="Prioridade">
            <select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              {TASK_PRIORITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Categoria">
            <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {TASK_CATEGORIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Relacionada a (lead)">
            <select className="select" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Nenhum</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Responsável">
            <select className="select" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
              <option value="">Nenhum</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Descrição" full><textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
