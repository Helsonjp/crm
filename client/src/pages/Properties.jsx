import { useState, useEffect, useMemo } from 'react';
import { api, buildQuery } from '../api.js';
import { useAsyncData, useToast, useApp } from '../components/context.jsx';
import { Modal, Field, Badge, BadgeFromMap, EmptyState, Loading, SkeletonRows } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import PhotoManager from '../components/PhotoManager.jsx';
import { PROPERTY_TYPES, PROPERTY_TYPE_MAP, PROPERTY_PURPOSES, PROPERTY_STATUSES, PROPERTY_STATUS_MAP, AMENITIES, AMENITY_MAP } from '../constants.js';
import { fmtMoney, fmtDate } from '../format.js';

const THUMB_GRADIENTS = ['linear-gradient(135deg,#6366f1,#8b5cf6)', 'linear-gradient(135deg,#0ea5e9,#22d3ee)', 'linear-gradient(135deg,#10b981,#34d399)', 'linear-gradient(135deg,#f59e0b,#f97316)', 'linear-gradient(135deg,#ef4444,#f43f5e)', 'linear-gradient(135deg,#8b5cf6,#d946ef)'];

const EMPTY_FORM = { type: 'apartamento', purpose: 'venda', title: '', description: '', address: '', neighborhood: '', city: 'João Pessoa', state: 'PB', zip: '', price_sale: '', price_rent: '', area: '', bedrooms: 0, bathrooms: 0, parking_spots: 0, condo_fee: '', iptu: '', status: 'disponivel', featured: 0, amenities: [], owner_id: '', agent_id: '' };

export default function Properties({ qs }) {
  const [filters, setFilters] = useState({ status: '', type: '', purpose: '', city: '', q: '', sort: '' });
  const [page, setPage] = useState(1);
  const [openDetail, setOpenDetail] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photos, setPhotos] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const { users } = useApp();
  const ownersData = useAsyncData(() => api.owners());
  const locationsData = useAsyncData(() =>
    Promise.all([
      api.get('/locations/states'),
      api.get('/locations/cities'),
      api.get('/locations/neighborhoods'),
    ]).then(([s, c, n]) => ({ states: s.data, cities: c.data, neighborhoods: n.data })),
    []
  );
  const propertiesData = useAsyncData(() => api.properties(buildQuery({ ...filters, page, limit: 12, sort: filters.sort })), [filters, page]);

  const { data, loading, reload } = propertiesData;
  const owners = ownersData.data?.data || [];

  const loc = locationsData.data || { states: [], cities: [], neighborhoods: [] };
  const citiesByUf = useMemo(() => {
    const m = {};
    (loc.cities || []).forEach((c) => { (m[c.uf] = m[c.uf] || []).push(c); });
    return m;
  }, [loc.cities]);
  const neighborhoodOptions = useMemo(() => {
    const city = (loc.cities || []).find((c) => c.name === form.city && c.uf === form.state);
    if (!city) return [];
    return (loc.neighborhoods || []).filter((n) => n.city_id === city.id).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [loc.cities, loc.neighborhoods, form.city, form.state]);

  const handleStateChange = (uf) => {
    const list = citiesByUf[uf] || [];
    const city = list.some((c) => c.name === form.city) ? form.city : (list[0]?.name || '');
    setForm({ ...form, state: uf, city });
  };
  const handleCityChange = (city) => setForm({ ...form, city });

  useEffect(() => {
    if (qs.get('open')) setOpenDetail(Number(qs.get('open')));
    if (qs.get('new')) { setForm(EMPTY_FORM); setEditing(null); setFormOpen(true); }
  }, [qs]);

  const applyFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };
  const openNew = () => { setEditing(null); setForm({ ...EMPTY_FORM }); setPhotos([]); setFormOpen(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ ...EMPTY_FORM, ...p, price_sale: p.price_sale ?? '', price_rent: p.price_rent ?? '', area: p.area ?? '', condo_fee: p.condo_fee ?? '', iptu: p.iptu ?? '', owner_id: p.owner_id ?? '', agent_id: p.agent_id ?? '', amenities: p.amenities || [] });
    setPhotos((p.photos || []).map((ph) => ({ ...ph, url: ph.url, is_cover: !!ph.is_cover })));
    setFormOpen(true);
  };

  const save = async () => {
    if (!form.title.trim() || !form.city.trim()) return toast.error('Título e cidade são obrigatórios');
    setSaving(true);
    try {
      const payload = {
        ...form,
        price_sale: form.price_sale === '' ? null : Number(form.price_sale),
        price_rent: form.price_rent === '' ? null : Number(form.price_rent),
        area: form.area === '' ? null : Number(form.area),
        condo_fee: form.condo_fee === '' ? null : Number(form.condo_fee),
        iptu: form.iptu === '' ? null : Number(form.iptu),
        bedrooms: Number(form.bedrooms) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        parking_spots: Number(form.parking_spots) || 0,
        owner_id: form.owner_id === '' ? null : Number(form.owner_id),
        agent_id: form.agent_id === '' ? null : Number(form.agent_id),
        featured: form.featured ? 1 : 0,
      };
      let propId = editing ? editing.id : null;
      if (editing) {
        await api.put(`/properties/${editing.id}`, payload);
      } else {
        const created = await api.post('/properties', payload);
        propId = created.id;
      }

      const finalPhotos = [];
      for (const ph of photos) {
        if (ph.file) {
          const fd = new FormData();
          fd.append('file', ph.file);
          const up = await api.upload(`/properties/${propId}/photos/upload`, fd);
          if (ph.url?.startsWith('blob:')) URL.revokeObjectURL(ph.url);
          finalPhotos.push({ id: up.id, url: up.url, is_cover: ph.is_cover });
        } else if (ph.id) {
          finalPhotos.push({ id: ph.id, url: ph.url, is_cover: ph.is_cover });
        }
      }
      const cover = finalPhotos.find((p) => p.is_cover);
      if (finalPhotos.length) {
        await api.put(`/properties/${propId}/photos/reorder`, { photos: finalPhotos, cover_id: cover ? cover.id : null });
      } else if (editing) {
        await api.put(`/properties/${propId}/photos/reorder`, { photos: [], cover_id: null });
      }

      toast.success(editing ? 'Imóvel atualizado' : 'Imóvel criado');
      setFormOpen(false);
      setPhotos([]);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally { setSaving(false); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Excluir o imóvel "${p.title}"?`)) return;
    try { await api.del(`/properties/${p.id}`); toast.success('Imóvel excluído'); reload(); } catch (e) { toast.error(e.message); }
  };

  const toggleAmenity = (v) => {
    setForm((f) => ({ ...f, amenities: f.amenities.includes(v) ? f.amenities.filter((x) => x !== v) : [...f.amenities, v] }));
  };

  const cities = useMemo(() => {
    const set = new Set();
    (data?.data || []).forEach((p) => set.add(p.city));
    return [...set].filter(Boolean);
  }, [data]);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Imóveis</div>
          <div className="page-desc">Portfólio completo de imóveis para venda e locação.</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openNew}><Icon.plus /> Novo imóvel</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Icon.search />
          <input className="input" placeholder="Buscar..." value={filters.q} onChange={(e) => applyFilter('q', e.target.value)} />
        </div>
        <select className="select" value={filters.status} onChange={(e) => applyFilter('status', e.target.value)}>
          <option value="">Todos os status</option>
          {PROPERTY_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.type} onChange={(e) => applyFilter('type', e.target.value)}>
          <option value="">Todos os tipos</option>
          {PROPERTY_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.purpose} onChange={(e) => applyFilter('purpose', e.target.value)}>
          <option value="">Venda / Locação</option>
          {PROPERTY_PURPOSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" value={filters.city} onChange={(e) => applyFilter('city', e.target.value)}>
          <option value="">Todas as cidades</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="select" value={filters.sort} onChange={(e) => applyFilter('sort', e.target.value)}>
          <option value="">Ordenar</option>
          <option value="recent">Mais recentes</option>
          <option value="price_asc">Menor preço</option>
          <option value="price_desc">Maior preço</option>
          <option value="area">Maior área</option>
        </select>
      </div>

      {loading ? <SkeletonRows rows={6} /> : (
        <>
          {data?.data?.length ? (
            <div className="grid grid-3">
              {(data.data || []).map((p, i) => (
                <div key={p.id} className="card prop-card" onClick={() => setOpenDetail(p.id)}>
                  <div className="prop-thumb" style={p.image ? { backgroundImage: `url(${p.image})`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: THUMB_GRADIENTS[i % THUMB_GRADIENTS.length] }}>
                    <div className="overlay" />
                    <span className="status-badge"><Badge label={PROPERTY_STATUS_MAP[p.status]?.label} color={PROPERTY_STATUS_MAP[p.status]?.color || '#64748b'} /></span>
                    {!!p.featured && <span className="featured-tag"><Icon.star /> Destaque</span>}
                    {PROPERTY_TYPE_MAP[p.type]?.label}
                    {p.photos?.length > 0 && <span className="photo-count"><Icon.eye /> {p.photos.length}</span>}
                  </div>
                  <div className="prop-body">
                    <div className="prop-title">{p.title}</div>
                    <div className="prop-loc"><Icon.mapPin /> {p.neighborhood || ''} {p.neighborhood ? '·' : ''} {p.city}/{p.state}</div>
                    <div className="prop-price">
                      {p.purpose !== 'locacao' && p.price_sale ? fmtMoney(p.price_sale) : null}
                      {p.purpose !== 'locacao' && p.price_sale && p.price_rent ? ' · ' : ''}
                      {p.price_rent ? `${fmtMoney(p.price_rent)}/mês` : ''}
                    </div>
                    <div className="prop-feats">
                      {p.bedrooms > 0 && <span><Icon.bed /> {p.bedrooms} q</span>}
                      {p.bathrooms > 0 && <span><Icon.bath /> {p.bathrooms} b</span>}
                      {p.parking_spots > 0 && <span><Icon.car /> {p.parking_spots} v</span>}
                      {p.area ? <span><Icon.ruler /> {p.area} m²</span> : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card"><EmptyState title="Nenhum imóvel encontrado" desc="Ajuste os filtros ou cadastre um novo imóvel." icon="home" /></div>
          )}
        </>
      )}

      {data && data.total > 12 && (
        <div className="pagination">
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon.chevronLeft /></button>
          <span className="page-info">Página {page} de {Math.ceil(data.total / 12)}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= Math.ceil(data.total / 12)} onClick={() => setPage(page + 1)}><Icon.chevronRight /></button>
        </div>
      )}

      {/* Detail drawer */}
      {openDetail && <PropertyDrawer id={openDetail} onClose={() => setOpenDetail(null)} onEdit={openEdit} onDeleted={() => { setOpenDetail(null); reload(); }} />}

      {/* Form modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar imóvel' : 'Novo imóvel'} size="lg" footer={
        <>
          <button className="btn btn-outline" onClick={() => setFormOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Título" full required><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Tipo"><select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{PROPERTY_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>
          <Field label="Finalidade"><select className="select" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })}>{PROPERTY_PURPOSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>
          <Field label="Status"><select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{PROPERTY_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>
          <Field label="Endereço" full><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <Field label="Bairro">
            <input className="input" list="bairro-sugestoes" value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} />
            <datalist id="bairro-sugestoes">
              {neighborhoodOptions.map((n) => <option key={n.id} value={n.name} />)}
            </datalist>
          </Field>
          <Field label="Cidade" required>
            <select className="select" value={form.city} onChange={(e) => handleCityChange(e.target.value)}>
              <option value="">Selecione</option>
              {(citiesByUf[form.state] || []).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Estado">
            <select className="select" value={form.state} onChange={(e) => handleStateChange(e.target.value)}>
              {loc.states.map((s) => <option key={s.uf} value={s.uf}>{s.name} ({s.uf})</option>)}
            </select>
          </Field>
          <Field label="CEP"><input className="input" value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} /></Field>
          <Field label="Preço de venda (R$)"><input className="input" type="number" value={form.price_sale} onChange={(e) => setForm({ ...form, price_sale: e.target.value })} /></Field>
          <Field label="Aluguel mensal (R$)"><input className="input" type="number" value={form.price_rent} onChange={(e) => setForm({ ...form, price_rent: e.target.value })} /></Field>
          <Field label="Área (m²)"><input className="input" type="number" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></Field>
          <Field label="Dormitórios"><input className="input" type="number" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} /></Field>
          <Field label="Banheiros"><input className="input" type="number" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} /></Field>
          <Field label="Vagas"><input className="input" type="number" value={form.parking_spots} onChange={(e) => setForm({ ...form, parking_spots: e.target.value })} /></Field>
          <Field label="Condomínio (R$)"><input className="input" type="number" value={form.condo_fee} onChange={(e) => setForm({ ...form, condo_fee: e.target.value })} /></Field>
          <Field label="IPTU (R$)"><input className="input" type="number" value={form.iptu} onChange={(e) => setForm({ ...form, iptu: e.target.value })} /></Field>
          <Field label="Proprietário">
            <select className="select" value={form.owner_id} onChange={(e) => setForm({ ...form, owner_id: e.target.value })}>
              <option value="">Selecione</option>
              {owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </Field>
          <Field label="Corretor responsável">
            <select className="select" value={form.agent_id} onChange={(e) => setForm({ ...form, agent_id: e.target.value })}>
              <option value="">Selecione</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Comodidades" full>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {AMENITIES.map((a) => (
                <button key={a.value} type="button" className="pill" style={form.amenities.includes(a.value) ? { background: 'var(--primary)', color: '#fff' } : { background: 'var(--surface-2)', color: 'var(--text-2)' }} onClick={() => toggleAmenity(a.value)}>
                  {a.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Fotos do imóvel" full hint="Até 20 fotos. Selecione a capa clicando na estrela. Você pode reordenar com as setas antes de salvar.">
            <PhotoManager photos={photos} onChange={setPhotos} disabled={saving} />
          </Field>
          <Field label="Descrição" full><textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="checkbox-row form-full"><input type="checkbox" checked={!!form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked ? 1 : 0 })} /> Imóvel em destaque</div>
        </div>
      </Modal>
    </div>
  );
}

function PropertyDrawer({ id, onClose, onEdit, onDeleted }) {
  const { data, loading } = useAsyncData(() => api.get(`/properties/${id}`), [id]);
  const toast = useToast();
  if (loading || !data) return null;

  const p = data;
  const details = [
    { label: 'Preço de venda', value: p.price_sale ? fmtMoney(p.price_sale) : '—', strong: true },
    { label: 'Aluguel', value: p.price_rent ? `${fmtMoney(p.price_rent)}/mês` : '—', strong: true },
    { label: 'Endereço', value: [p.address, p.neighborhood, p.city, p.state].filter(Boolean).join(', ') || '—' },
    { label: 'Área', value: p.area ? `${p.area} m²` : '—' },
    { label: 'Dormitórios', value: p.bedrooms },
    { label: 'Banheiros', value: p.bathrooms },
    { label: 'Vagas', value: p.parking_spots },
    { label: 'Condomínio', value: p.condo_fee ? fmtMoney(p.condo_fee) : '—' },
    { label: 'IPTU', value: p.iptu ? fmtMoney(p.iptu) : '—' },
    { label: 'Proprietário', value: p.owner_name || '—' },
    { label: 'Responsável', value: p.agent_name || '—' },
    { label: 'Cadastrado em', value: fmtDate(p.created_at) },
  ];

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
        <div className="drawer-head">
          <h3>Imóvel #{p.id}</h3>
          <div className="row">
            <button className="mini-btn" onClick={() => onEdit(p)}><Icon.pencil /></button>
            <button className="mini-btn danger" onClick={async () => { if (window.confirm('Excluir este imóvel?')) { await api.del(`/properties/${p.id}`); toast.success('Imóvel excluído'); onDeleted(); } }}><Icon.trash /></button>
            <button className="mini-btn" onClick={onClose}><Icon.x /></button>
          </div>
        </div>
        <div className="drawer-body">
          {p.photos?.length ? (
            <div className="admin-gallery">
              <img className="admin-gallery-main" src={p.image || p.photos[0].url} alt={p.title} />
              {p.photos.length > 1 && (
                <div className="admin-gallery-thumbs">
                  {p.photos.slice(0, 10).map((ph) => <img key={ph.id} src={ph.url} alt="" />)}
                </div>
              )}
            </div>
          ) : (
            <div className="prop-thumb" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', borderRadius: 12, height: 120 }}>
              <span className="status-badge"><Badge label={PROPERTY_STATUS_MAP[p.status]?.label} color={PROPERTY_STATUS_MAP[p.status]?.color || '#64748b'} /></span>
              <span>{PROPERTY_TYPE_MAP[p.type]?.label}</span>
            </div>
          )}
          <h2 style={{ fontSize: 18, marginTop: 14 }}>{p.title}</h2>
          <div className="small muted mt-1" style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Icon.mapPin /> {p.neighborhood} · {p.city}/{p.state}</div>
          <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
            {p.bedrooms > 0 && <span className="small strong" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon.bed /> {p.bedrooms}</span>}
            {p.bathrooms > 0 && <span className="small strong" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon.bath /> {p.bathrooms}</span>}
            {p.parking_spots > 0 && <span className="small strong" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon.car /> {p.parking_spots}</span>}
            {p.area && <span className="small strong" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon.ruler /> {p.area} m²</span>}
          </div>
          <div className="card card-pad mt-3">
            <b className="small strong">Detalhes</b>
            <div className="mt-2" style={{ display: 'grid', gap: 8 }}>
              {details.map((d) => <div key={d.label} className="row-between" style={{ fontSize: 13 }}><span className="muted">{d.label}</span><b style={d.strong ? { color: 'var(--primary)' } : { fontWeight: 600 }}>{d.value}</b></div>)}
            </div>
          </div>
          {p.description && <div className="card card-pad mt-3"><b className="small strong">Descrição</b><p className="mt-2 small" style={{ color: 'var(--text-2)', lineHeight: 1.6 }}>{p.description}</p></div>}
          {p.amenities?.length > 0 && (
            <div className="card card-pad mt-3">
              <b className="small strong">Comodidades</b>
              <div className="row flex-wrap mt-2" style={{ gap: 6 }}>
                {p.amenities.map((a) => <span key={a} className="pill" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>{AMENITY_MAP[a]?.label || a}</span>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
