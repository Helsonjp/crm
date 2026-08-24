import { useState, useEffect } from 'react';
import { api } from '../api.js';
import { useAsyncData, useToast } from '../components/context.jsx';
import { Modal, Field, Avatar, Badge, EmptyState, Loading } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { fmtDate } from '../format.js';

const EMPTY = { name: '', email: '', phone: '', whatsapp: '', cpf_cnpj: '', address: '', notes: '' };

export default function Owners({ qs }) {
  const [q, setQ] = useState('');
  const { data, loading, reload } = useAsyncData(() => api.owners(q ? `?q=${encodeURIComponent(q)}` : ''), [q]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [viewProps, setViewProps] = useState([]);
  const [propsLoading, setPropsLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (qs.get('open')) {
      const id = Number(qs.get('open'));
      setViewing(id);
      api.get(`/properties?owner_id=${id}`).then((d) => setViewProps(d.data));
    }
  }, [qs]);

  const openNew = () => { setEditing(null); setForm(EMPTY); setFormOpen(true); };
  const openEdit = (o) => { setEditing(o); setForm({ ...o }); setFormOpen(true); };

  const save = async () => {
    if (!form.name.trim()) return toast.error('Nome é obrigatório');
    setSaving(true);
    try {
      if (editing) await api.put(`/owners/${editing.id}`, form);
      else await api.post('/owners', form);
      toast.success(editing ? 'Proprietário atualizado' : 'Proprietário cadastrado');
      setFormOpen(false);
      reload();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const remove = async (o) => {
    if (!window.confirm(`Excluir o proprietário "${o.name}"?`)) return;
    try { await api.del(`/owners/${o.id}`); toast.success('Excluído'); reload(); } catch (e) { toast.error(e.message); }
  };

  const viewOwner = async (o) => {
    setViewing(o.id);
    setPropsLoading(true);
    try {
      const d = await api.get(`/properties?owner_id=${o.id}`);
      setViewProps(d.data);
    } finally { setPropsLoading(false); }
  };

  if (loading) return <Loading />;

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Proprietários</div>
          <div className="page-desc">Gestão de proprietários e captação de imóveis.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Novo proprietário</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Icon.search />
          <input className="input" placeholder="Buscar por nome, e-mail ou documento..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Proprietário</th>
                <th>Contato</th>
                <th>Documento</th>
                <th>Endereço</th>
                <th>Imóveis</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data || []).map((o) => (
                <tr key={o.id} className="row-click" onClick={() => viewOwner(o)}>
                  <td>
                    <div className="row">
                      <Avatar name={o.name} color="#10b981" size={34} fontSize={12} />
                      <div className="cell-main">{o.name}</div>
                    </div>
                  </td>
                  <td>
                    <div className="cell-main">{o.phone || '—'}</div>
                    <div className="cell-sub">{o.email || ''}</div>
                  </td>
                  <td><span className="small muted">{o.cpf_cnpj || '—'}</span></td>
                  <td><span className="small muted" style={{ maxWidth: 220, display: 'inline-block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.address || '—'}</span></td>
                  <td><Badge label={`${o.property_count} imóveis`} color={o.property_count > 0 ? 'var(--primary)' : '#94a3b8'} /></td>
                  <td>
                    <div className="table-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="mini-btn" onClick={() => openEdit(o)}><Icon.pencil /></button>
                      <button className="mini-btn danger" onClick={() => remove(o)}><Icon.trash /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data?.data?.length && <EmptyState title="Nenhum proprietário" desc="Cadastre seu primeiro proprietário." icon="key" />}
      </div>

      {/* View owner drawer */}
      {viewing && (
        <div className="drawer-overlay" onClick={() => setViewing(null)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h3>Proprietário</h3>
              <button className="mini-btn" onClick={() => setViewing(null)}><Icon.x /></button>
            </div>
            <div className="drawer-body">
              {(() => {
                const o = data?.data?.find((x) => x.id === viewing);
                if (!o) return <Loading />;
                return (
                  <>
                    <div className="detail-head">
                      <div className="avatar-lg" style={{ background: 'linear-gradient(135deg,#10b981,#34d399)' }}>{o.name.split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()}</div>
                      <div>
                        <h2 style={{ fontSize: 17 }}>{o.name}</h2>
                        <div className="small muted">Cadastrado em {fmtDate(o.created_at)}</div>
                      </div>
                    </div>
                    <div className="contact-chips mb-3">
                      {o.phone && <span className="pill" style={{ background: 'var(--surface-2)' }}><Icon.phone /> {o.phone}</span>}
                      {o.whatsapp && <span className="pill" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}><Icon.whatsapp /> {o.whatsapp}</span>}
                      {o.email && <span className="pill" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}><Icon.mail /> {o.email}</span>}
                    </div>
                    <div className="card card-pad mb-3">
                      <b className="small strong">Dados</b>
                      <div className="mt-2" style={{ display: 'grid', gap: 8 }}>
                        <div className="row-between" style={{ fontSize: 13 }}><span className="muted">CPF/CNPJ</span><b style={{ fontWeight: 600 }}>{o.cpf_cnpj || '—'}</b></div>
                        <div className="row-between" style={{ fontSize: 13 }}><span className="muted">Endereço</span><b style={{ fontWeight: 600 }}>{o.address || '—'}</b></div>
                      </div>
                    </div>
                    {o.notes && <div className="card card-pad mb-3"><b className="small strong">Observações</b><p className="mt-1 small" style={{ color: 'var(--text-2)' }}>{o.notes}</p></div>}
                    <b className="small strong">Imóveis deste proprietário ({viewProps.length})</b>
                    {propsLoading && <Loading />}
                    <div className="mt-2" style={{ display: 'grid', gap: 8 }}>
                      {viewProps.map((p) => (
                        <div key={p.id} className="card card-pad row-between">
                          <div className="grow"><b className="small">{p.title}</b><div className="tiny muted">{p.neighborhood} · {p.city} · {p.price_sale ? `R$ ${Number(p.price_sale).toLocaleString('pt-BR')}` : `R$ ${p.price_rent}/mês`}</div></div>
                          <Badge label={p.status} color="#6366f1" />
                        </div>
                      ))}
                      {!viewProps.length && !propsLoading && <div className="empty" style={{ padding: 20 }}><Icon.home /><span className="tiny">Nenhum imóvel vinculado</span></div>}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar proprietário' : 'Novo proprietário'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Nome" full required><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="E-mail"><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Telefone"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="WhatsApp"><input className="input" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></Field>
          <Field label="CPF/CNPJ"><input className="input" value={form.cpf_cnpj} onChange={(e) => setForm({ ...form, cpf_cnpj: e.target.value })} /></Field>
          <Field label="Endereço" full><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <Field label="Observações" full><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
