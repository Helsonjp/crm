import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAsyncData, useToast, useApp } from '../components/context.jsx';
import { Modal, Field, Badge, SkeletonRows, Avatar } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import { ROLE_OPTIONS } from '../constants.js';

const SECTIONS = [
  { key: 'equipe', label: 'Equipe', desc: 'Gerencie usuários e permissões do sistema.', icon: 'users' },
  { key: 'empresa', label: 'Empresa', desc: 'Dados da sua imobiliária.', icon: 'building' },
  { key: 'preferencias', label: 'Preferências', desc: 'Configurações gerais do sistema.', icon: 'settings' },
];

export default function Settings({ qs }) {
  const [section, setSection] = useState('equipe');
  const toast = useToast();
  const { users, reloadUsers, currentUser } = useApp();
  const [userModal, setUserModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const settingsData = useAsyncData(() => api.settings(), []);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settingsData.data) setForm(settingsData.data);
  }, [settingsData.data]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const saveSettings = async (patch) => {
    setSaved(false);
    try {
      const payload = { ...form, ...patch };
      await api.put('/settings', payload);
      setForm(payload);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) { toast.error(e.message); }
  };

  const openUser = (u) => {
    if (u) { setEditing(u); setForm({ name: u.name, email: u.email, password: '', role: u.role, commission_rate: u.commission_rate ?? '' }); }
    else { setEditing(null); setForm({ name: '', email: '', password: '', role: 'corretor', commission_rate: '' }); }
    setUserModal(true);
  };

  const saveUser = async () => {
    if (!form.name.trim() || !form.email.trim()) return toast.error('Nome e e-mail são obrigatórios');
    setSaving(true);
    try {
      const payload = { ...form, commission_rate: form.commission_rate === '' ? null : Number(form.commission_rate) };
      if (editing) await api.put(`/users/${editing.id}`, payload);
      else await api.post('/users', payload);
      toast.success(editing ? 'Usuário atualizado' : 'Usuário criado');
      setUserModal(false);
      reloadUsers();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  const toggleActive = async (u) => {
    try { await api.patch(`/users/${u.id}`, { active: !u.active }); reloadUsers(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Configurações</div>
          <div className="page-desc">Gerencie sua conta e equipe.</div>
        </div>
      </div>

      <div className="filter-bar" style={{ gap: 0, padding: 0, background: 'none', border: 'none', marginBottom: 20 }}>
        {SECTIONS.map((t) => {
          const Ico = Icon[t.icon];
          return (
            <button key={t.key} className={`tab-btn ${section === t.key ? 'active' : ''}`} onClick={() => setSection(t.key)}>
              <Ico /> {t.label}
            </button>
          );
        })}
      </div>

      {section === 'equipe' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="row-between" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
            <div className="strong">Usuários ({users.length})</div>
            <button className="btn btn-primary btn-sm" onClick={() => openUser(null)}><Icon.plus /> Adicionar</button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Usuário</th>
                  <th>Cargo</th>
                  <th>Taxa de comissão</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="row">
                        <Avatar name={u.name} color={u.color || '#6366f1'} size={32} />
                        <div>
                          <div className="cell-main">{u.name} {u.id === currentUser?.id && <Badge label="Você" color="var(--primary)" />}</div>
                          <div className="cell-sub">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><Badge label={ROLE_OPTIONS.find((r) => r.value === u.role)?.label || u.role} color={u.role === 'admin' ? 'var(--danger)' : u.role === 'gerente' ? 'var(--warning)' : 'var(--info)'} /></td>
                    <td>{u.commission_rate != null ? `${u.commission_rate}%` : '—'}</td>
                    <td><Badge label={u.active ? 'Ativo' : 'Inativo'} color={u.active ? 'var(--success)' : 'var(--danger)'} /></td>
                    <td>
                      <div className="table-actions">
                        <button className="mini-btn" onClick={() => openUser(u)}><Icon.pencil /></button>
                        <button className="mini-btn" onClick={() => toggleActive(u)} title={u.active ? 'Desativar' : 'Ativar'}><Icon.power /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'empresa' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="strong mb-3">Informações da empresa</div>
            <Field label="Nome da imobiliária" required>
              <input className="input" value={form.company_name || ''} onChange={set('company_name')} placeholder="Ex.: ImobPortal" />
            </Field>
            <Field label="Slogan">
              <input className="input" value={form.company_slogan || ''} onChange={set('company_slogan')} placeholder="Frase de destaque exibida no site" />
            </Field>
            <Field label="CNPJ">
              <input className="input" value={form.cnpj || ''} onChange={set('cnpj')} placeholder="00.000.000/0001-00" />
            </Field>
            <Field label="Endereço" full>
              <input className="input" value={form.company_address || ''} onChange={set('company_address')} placeholder="Rua, número - Bairro, Cidade/UF" />
            </Field>
            <div className="row mt-3">
              <button className="btn btn-primary" onClick={() => saveSettings({ company_name: form.company_name, company_slogan: form.company_slogan, cnpj: form.cnpj, company_address: form.company_address })}><Icon.check /> Salvar empresa</button>
              {saved && <span className="small" style={{ color: 'var(--success)' }}>Salvo!</span>}
            </div>
          </div>
          <div className="card">
            <div className="strong mb-3">Contato & registro</div>
            <Field label="Telefone">
              <input className="input" value={form.company_phone || ''} onChange={set('company_phone')} placeholder="(83) 4002-1188" />
            </Field>
            <Field label="WhatsApp">
              <input className="input" value={form.company_whatsapp || ''} onChange={set('company_whatsapp')} placeholder="(83) 98888-1188" />
            </Field>
            <Field label="E-mail">
              <input className="input" value={form.company_email || ''} onChange={set('company_email')} placeholder="contato@imobiliaria.com.br" />
            </Field>
            <Field label="CRECI">
              <input className="input" value={form.creci || ''} onChange={set('creci')} placeholder="CRECI-PB 00000" />
            </Field>
            <Field label="Responsável técnico">
              <input className="input" value={form.responsible_name || ''} onChange={set('responsible_name')} placeholder="Nome do responsável" />
            </Field>
            <div className="row mt-3">
              <button className="btn btn-primary" onClick={() => saveSettings({ company_phone: form.company_phone, company_whatsapp: form.company_whatsapp, company_email: form.company_email, creci: form.creci, responsible_name: form.responsible_name })}><Icon.check /> Salvar contato</button>
              {saved && <span className="small" style={{ color: 'var(--success)' }}>Salvo!</span>}
            </div>
          </div>
        </div>
      )}

      {section === 'preferencias' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="strong mb-3">Preferências gerais</div>
            <Field label="Comissão padrão (%)"><input className="input" type="number" value={form.default_commission_rate ?? ''} onChange={set('default_commission_rate')} /></Field>
            <Field label="Moeda"><input className="input" value={form.currency || 'BRL'} onChange={set('currency')} /></Field>
            <Field label="Fuso horário"><input className="input" value={form.timezone || 'America/Sao_Paulo'} onChange={set('timezone')} /></Field>
            <div className="row mt-3">
              <button className="btn btn-primary" onClick={() => saveSettings({ default_commission_rate: form.default_commission_rate, currency: form.currency, timezone: form.timezone })}><Icon.check /> Salvar preferências</button>
              {saved && <span className="small" style={{ color: 'var(--success)' }}>Salvo!</span>}
            </div>
          </div>
          <div className="card">
            <div className="strong mb-3">Comunicação</div>
            <Field label="E-mail do proprietário"><input className="input" value={form.owner_notification_email || ''} onChange={set('owner_notification_email')} /></Field>
            <Field label="Assinatura de e-mail" full><textarea className="textarea" value={form.email_signature || ''} onChange={set('email_signature')} /></Field>
            <div className="row mt-3">
              <button className="btn btn-primary" onClick={() => saveSettings({ owner_notification_email: form.owner_notification_email, email_signature: form.email_signature })}><Icon.check /> Salvar comunicação</button>
              {saved && <span className="small" style={{ color: 'var(--success)' }}>Salvo!</span>}
            </div>
          </div>
        </div>
      )}

      <Modal open={userModal} onClose={() => setUserModal(false)} title={editing ? 'Editar usuário' : 'Novo usuário'} footer={
        <>
          <button className="btn btn-outline" onClick={() => setUserModal(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={saveUser} disabled={saving}><Icon.check /> {saving ? 'Salvando...' : 'Salvar'}</button>
        </>
      }>
        <div className="form-grid">
          <Field label="Nome" full required><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="E-mail" required><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Senha" hint={editing ? 'Deixe em branco para manter' : 'Mínimo 6 caracteres'}><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Cargo">
            <select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </Field>
          <Field label="Taxa de comissão (%)"><input className="input" type="number" value={form.commission_rate} onChange={(e) => setForm({ ...form, commission_rate: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
