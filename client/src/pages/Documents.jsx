import { useState, useRef } from 'react';
import { api } from '../api.js';
import { useAsyncData, useToast } from '../components/context.jsx';
import { Modal, Field, Badge, EmptyState, SkeletonRows } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { DOCUMENT_TYPES } from '../constants.js';
import { fmtDate, timeAgo, fmtMoney } from '../format.js';

const KIND_COLORS = {
  contrato: '#6366f1', proposta: '#f59e0b', matricula: '#0ea5e9', comprovante: '#10b981',
  documento_pessoal: '#8b5cf6', financiamento: '#ef4444', laudo: '#0ea5e9', outro: '#94a3b8',
};

export default function Documents({ qs }) {
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  const { data, loading, reload } = useAsyncData(() => api.documents(`?${kind ? `kind=${kind}` : ''}${q ? `&q=${q}` : ''}`), [kind, q]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ name: '', kind: 'outro', client_id: '', property_id: '', notes: '' });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const fileRef = useRef(null);
  const clientsData = useAsyncData(() => api.clients('?limit=200'));
  const propsData = useAsyncData(() => api.properties('?limit=200'));
  const clients = clientsData.data?.data || [];
  const props = propsData.data?.data || [];

  const save = async () => {
    if (!form.name.trim()) return toast.error('Nome é obrigatório');
    setSaving(true);
    try {
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('name', form.name);
        fd.append('kind', form.kind);
        if (form.client_id) fd.append('client_id', form.client_id);
        if (form.property_id) fd.append('property_id', form.property_id);
        if (form.notes) fd.append('notes', form.notes);
        await api.upload('/documents/upload', fd);
      } else {
        await api.post('/documents', { name: form.name, kind: form.kind, client_id: form.client_id || null, property_id: form.property_id || null, notes: form.notes || null });
      }
      toast.success('Documento salvo');
      setFormOpen(false);
      setForm({ name: '', kind: 'outro', client_id: '', property_id: '', notes: '' });
      setFile(null);
      reload();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const remove = async (d) => {
    if (!window.confirm(`Excluir o documento "${d.name}"?`)) return;
    try { await api.del(`/documents/${d.id}`); toast.success('Documento excluído'); reload(); } catch (e) { toast.error(e.message); }
  };

  const iconFor = (kind) => {
    const map = { contrato: 'fileText', proposta: 'briefcase', matricula: 'home', comprovante: 'checkCircle', documento_pessoal: 'user', financiamento: 'dollar', laudo: 'fileText', outro: 'file' };
    return map[kind] || 'file';
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Documentos</div>
          <div className="page-desc">Armazene contratos, matrículas e comprovantes.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setFormOpen(true)}><Icon.upload /> Enviar documento</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Icon.search />
          <input className="input" placeholder="Buscar documento..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Todos os tipos</option>
          {DOCUMENT_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <div className="card">
        {loading ? <SkeletonRows rows={6} /> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14, padding: 18 }}>
            {(data?.data || []).map((d) => {
              const Ico = Icon[iconFor(d.kind)];
              const color = KIND_COLORS[d.kind] || '#94a3b8';
              return (
                <div key={d.id} className="card" style={{ padding: 16 }}>
                  <div className="row-between">
                    <div className="list-ic" style={{ background: color + '1f', color }}><Ico /></div>
                    <div className="row">
                      {d.file_path && <a className="mini-btn" href={d.file_path} target="_blank" rel="noreferrer" title="Baixar"><Icon.download /></a>}
                      <button className="mini-btn danger" onClick={() => remove(d)}><Icon.trash /></button>
                    </div>
                  </div>
                  <div className="mt-2" style={{ fontWeight: 600, fontSize: 13.5 }}>{d.name}</div>
                  <div className="small muted mt-1">{DOCUMENT_TYPES.find((t) => t.value === d.kind)?.label || d.kind} · {d.file_name || 'sem arquivo'}</div>
                  {d.file_size && <div className="tiny muted mt-1">{Math.max(1, Math.round(d.file_size / 1024))} KB</div>}
                  <div className="mt-2" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {d.client_name && <Badge label={d.client_name} color="var(--primary)" />}
                    {d.property_title && <Badge label="Imóvel" color="var(--info)" />}
                  </div>
                  <div className="tiny muted mt-2">Enviado em {fmtDate(d.created_at)}</div>
                </div>
              );
            })}
          </div>
        )}
        {!loading && !data?.data?.length && <EmptyState title="Nenhum documento" desc="Envie contratos, matrículas e documentos." icon="doc" />}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Enviar documento" footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.upload /> {saving ? 'Enviando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Nome do documento" full required><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Contrato de locação - Apt. Manaíra" /></Field>
          <Field label="Tipo">
            <select className="select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              {DOCUMENT_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Relacionado a (lead)">
            <select className="select" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Nenhum</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Relacionado a (imóvel)">
            <select className="select" value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })}>
              <option value="">Nenhum</option>
              {props.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </Field>
          <Field label="Arquivo" full hint="PDF, DOCX, XLSX, JPG, PNG - até 15MB">
            <input ref={fileRef} type="file" style={{ display: 'none' }} onChange={(e) => setFile(e.target.files[0])} />
            <button type="button" className="btn btn-outline btn-block" onClick={() => fileRef.current.click()}>
              <Icon.file /> {file ? file.name : 'Selecionar arquivo'}
            </button>
          </Field>
          <Field label="Observações" full><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
