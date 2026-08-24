import { useState, useEffect, useMemo } from 'react';
import { api, buildQuery } from '../api.js';
import { useAsyncData, useToast, useApp } from '../components/context.jsx';
import { Badge, BadgeFromMap, Avatar, Modal, Field, EmptyState, Pagination, ScoreRing, SkeletonRows } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import ClientDrawer from '../components/ClientDrawer.jsx';
import { LEAD_STATUSES, LEAD_STATUS_MAP, CLIENT_TYPES, CLIENT_TYPE_MAP, SOURCES, SOURCE_MAP } from '../constants.js';
import { fmtDateTime, timeAgo } from '../format.js';

const EMPTY_FORM = { name: '', email: '', phone: '', whatsapp: '', company: '', status: 'novo', source: 'site', type: 'comprador', score: 50, budget_min: '', budget_max: '', interest_type: '', region: '', notes: '', assigned_to: '' };

export default function Leads({ qs }) {
  const [filters, setFilters] = useState({ status: '', type: '', source: '', assigned_to: '', q: '', sort: '' });
  const [page, setPage] = useState(1);
  const [openClient, setOpenClient] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const { users } = useApp();

  useEffect(() => {
    if (qs.get('open')) setOpenClient(Number(qs.get('open')));
    if (qs.get('new')) { setForm(EMPTY_FORM); setEditing(null); setFormOpen(true); }
  }, [qs]);

  const query = useMemo(() => buildQuery({ ...filters, page, limit: 10 }), [filters, page]);
  const { data, loading, error, reload } = useAsyncData(() => api.clients(query), [query]);

  const applyFilter = (key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); };

  const openNew = () => { setEditing(null); setForm(EMPTY_FORM); setFormOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...c, budget_min: c.budget_min ?? '', budget_max: c.budget_max ?? '', assigned_to: c.assigned_to ?? '' }); setFormOpen(true); };

  const save = async () => {
    if (!form.name.trim()) return toast.error('Nome é obrigatório');
    setSaving(true);
    try {
      const payload = { ...form, budget_min: form.budget_min === '' ? null : Number(form.budget_min), budget_max: form.budget_max === '' ? null : Number(form.budget_max), assigned_to: form.assigned_to === '' ? null : Number(form.assigned_to) };
      if (editing) await api.put(`/clients/${editing.id}`, payload);
      else await api.post('/clients', payload);
      toast.success(editing ? 'Lead atualizado' : 'Lead criado');
      setFormOpen(false);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Excluir o lead "${c.name}"?`)) return;
    try { await api.del(`/clients/${c.id}`); toast.success('Lead excluído'); reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Leads</div>
          <div className="page-desc">Gerencie todos os contatos e oportunidades do funil.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Novo lead</button>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-input-wrap">
          <Icon.search />
          <input className="input" placeholder="Buscar..." value={filters.q} onChange={(e) => applyFilter('q', e.target.value)} />
        </div>
        <select className="select" value={filters.status} onChange={(e) => applyFilter('status', e.target.value)}>
          <option value="">Todos os status</option>
          {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.type} onChange={(e) => applyFilter('type', e.target.value)}>
          <option value="">Todos os tipos</option>
          {CLIENT_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.source} onChange={(e) => applyFilter('source', e.target.value)}>
          <option value="">Todas as origens</option>
          {SOURCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.assigned_to} onChange={(e) => applyFilter('assigned_to', e.target.value)}>
          <option value="">Todos os corretores</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select className="select" value={filters.sort} onChange={(e) => applyFilter('sort', e.target.value)}>
          <option value="">Ordenar</option>
          <option value="created">Mais recentes</option>
          <option value="score">Maior score</option>
          <option value="updated">Última atualização</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <SkeletonRows rows={6} /> : error ? (
            <div className="empty">
              <Icon.alert />
              <b>Não foi possível carregar os leads</b>
              <p>{error.message || 'Tente novamente em instantes.'}</p>
              <button className="btn btn-primary btn-sm" onClick={reload}><Icon.refresh /> Tentar novamente</button>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Status</th>
                  <th>Tipo</th>
                  <th>Origem</th>
                  <th>Responsável</th>
                  <th>Score</th>
                  <th>Último contato</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data || []).map((c) => (
                  <tr key={c.id} className="row-click" onClick={() => setOpenClient(c.id)}>
                    <td>
                      <div className="row">
                        <Avatar name={c.name} color="#6366f1" size={34} fontSize={12} />
                        <div>
                          <div className="cell-main">{c.name}</div>
                          <div className="cell-sub">{c.email || c.phone || 'Sem contato'}</div>
                        </div>
                      </div>
                    </td>
                    <td><BadgeFromMap value={c.status} map={LEAD_STATUS_MAP} /></td>
                    <td><span className="small" style={{ color: 'var(--text-2)' }}>{CLIENT_TYPE_MAP[c.type]?.label || c.type}</span></td>
                    <td><span className="small" style={{ color: 'var(--text-2)' }}>{SOURCE_MAP[c.source]?.label || c.source || '—'}</span></td>
                    <td><span className="small" style={{ color: 'var(--text-2)' }}>{c.assigned_name || '—'}</span></td>
                    <td><ScoreRing value={c.score} /></td>
                    <td><span className="small muted">{c.last_contact_at ? timeAgo(c.last_contact_at) : 'Nunca'}</span></td>
                    <td>
                      <div className="table-actions" onClick={(e) => e.stopPropagation()}>
                        <button className="mini-btn" title="Editar" onClick={() => openEdit(c)}><Icon.pencil /></button>
                        <button className="mini-btn danger" title="Excluir" onClick={() => remove(c)}><Icon.trash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {(data?.data || []).length === 0 && !loading && !error && <EmptyState title="Nenhum lead encontrado" desc="Ajuste os filtros ou crie um novo lead." />}
        {data && data.total > 10 && <Pagination page={page} total={data.total} limit={10} onChange={setPage} />}
      </div>

      <ClientDrawer clientId={openClient} onClose={() => setOpenClient(null)} onSaved={reload} />

      {/* Create/edit modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Editar lead: ${editing.name}` : 'Novo lead'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Nome" full required>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome completo" />
          </Field>
          <Field label="E-mail"><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@exemplo.com" /></Field>
          <Field label="Telefone"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(83) 99999-9999" /></Field>
          <Field label="WhatsApp"><input className="input" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="(83) 99999-9999" /></Field>
          <Field label="Status">
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Tipo">
            <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {CLIENT_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Origem">
            <select className="select" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              {SOURCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Responsável">
            <select className="select" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
              <option value="">Não atribuído</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Tipo de interesse">
            <select className="select" value={form.interest_type} onChange={(e) => setForm({ ...form, interest_type: e.target.value })}>
              <option value="">Selecione</option>
              {['apartamento', 'casa', 'comercial', 'terreno', 'studio', 'cobertura', 'galpao', 'sala'].map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>
          </Field>
          <Field label="Região"><input className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="Bairro, cidade" /></Field>
          <Field label="Orçamento mín. (R$)"><input className="input" type="number" value={form.budget_min} onChange={(e) => setForm({ ...form, budget_min: e.target.value })} placeholder="500000" /></Field>
          <Field label="Orçamento máx. (R$)"><input className="input" type="number" value={form.budget_max} onChange={(e) => setForm({ ...form, budget_max: e.target.value })} placeholder="1000000" /></Field>
          <Field label="Score (0-100)" full>
            <input className="input" type="range" min="0" max="100" value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} />
            <span className="small muted">Score atual: <b>{form.score}</b></span>
          </Field>
          <Field label="Empresa" full><input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Empresa / organização" /></Field>
          <Field label="Observações" full><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Anotações sobre o lead" /></Field>
        </div>
      </Modal>
    </div>
  );
}
