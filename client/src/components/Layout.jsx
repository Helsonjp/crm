import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons.jsx';
import { Avatar } from './ui.jsx';
import { api } from '../api.js';
import { useApp } from './context.jsx';
import { fmtDateTime, timeAgo } from '../format.js';

export const NAV = [
  { section: 'Principal' },
  { label: 'Dashboard', route: '/', icon: 'dashboard' },
  { label: 'Leads', route: '/leads', icon: 'users', badgeKey: 'activeLeads' },
  { label: 'Funil Kanban', route: '/pipeline', icon: 'kanban' },
  { label: 'Gestão de imóveis', section: 'Portfólio' },
  { label: 'Imóveis', route: '/imoveis', icon: 'home' },
  { label: 'Proprietários', route: '/proprietarios', icon: 'key' },
  { label: 'Locações', route: '/locacoes', icon: 'fileText' },
  { label: 'Operação', section: 'Operação' },
  { label: 'Tarefas', route: '/tarefas', icon: 'checkCircle' },
  { label: 'Visitas', route: '/visitas', icon: 'calendar' },
  { label: 'Propostas', route: '/propostas', icon: 'briefcase' },
  { label: 'Comissões', route: '/comissoes', icon: 'wallet' },
  { label: 'Documentos', route: '/documentos', icon: 'doc' },
  { label: 'Crescimento', section: 'Crescimento' },
  { label: 'Marketing', route: '/marketing', icon: 'megaphone' },
  { label: 'Relatórios', route: '/relatorios', icon: 'chart' },
  { label: 'Comunicação', route: '/comunicacao', icon: 'mail' },
  { label: 'Site público', route: '/site', icon: 'globe', external: true },
  { label: 'Configurações', route: '/configuracoes', icon: 'settings' },
];

const NOTIF_COLORS = {
  proposta: 'var(--warning)',
  visita: 'var(--violet)',
  tarefa: 'var(--info)',
  lead: 'var(--primary)',
  comissao: 'var(--success)',
  locacao: 'var(--info)',
  marketing: 'var(--violet)',
  documento: 'var(--text-2)',
};

function NavContent({ route, go, badge }) {
  return (
    <nav className="sidebar-nav">
      {NAV.map((item, i) => {
        if (item.section) return <div key={i} className="nav-section">{item.section}</div>;
        const IconC = Icon[item.icon];
        const active = route === item.route;
        const b = item.badgeKey ? badge[item.badgeKey] : null;
        return (
          <button key={i} className={`nav-item ${active ? 'active' : ''}`} onClick={() => go(item.route)}>
            <IconC />
            <span>{item.label}</span>
            {b != null && b > 0 && <span className="nav-badge">{b}</span>}
          </button>
        );
      })}
    </nav>
  );
}

export function Layout({ route, go, children, pageTitle }) {
  const { users, currentUser, notifUnread, setNotifUnread } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [searchRes, setSearchRes] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef(null);
  const notifRef = useRef(null);

  const me = currentUser || (users && users[0]) || { name: 'Rafael Andrade', color: '#6366f1', role: 'corretor' };

  useEffect(() => {
    api.notifications().then((d) => { setNotifs(d.data); setNotifUnread(d.unread); }).catch(() => {});
  }, [notifUnread, setNotifUnread]);

  useEffect(() => {
    const onClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearch(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    if (!showSearch || !searchQ.trim()) { setSearchRes(null); return; }
    setSearching(true);
    const t = setTimeout(() => {
      api.search(searchQ.trim()).then((d) => { setSearchRes(d); setSearching(false); }).catch(() => setSearching(false));
    }, 250);
    return () => clearTimeout(t);
  }, [searchQ, showSearch]);

  const goRoute = (r) => { go(r); setMobileOpen(false); setShowSearch(false); };

  const markAllRead = () => {
    api.patch('/notifications/read-all').then(() => { setNotifs((n) => n.map((x) => ({ ...x, read: 1 }))); setNotifUnread(0); });
  };

  const bottomNav = [
    { route: '/', label: 'Início', icon: 'dashboard' },
    { route: '/leads', label: 'Leads', icon: 'users' },
    { route: '/imoveis', label: 'Imóveis', icon: 'home' },
    { route: '/tarefas', label: 'Tarefas', icon: 'checkCircle' },
    { route: '/comunicacao', label: 'Mensagens', icon: 'mail' },
  ];

  return (
    <div className="app-shell">
      {/* Desktop sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo">IP</div>
          <div>
            <div className="brand-name">ImobPortal</div>
            <div className="brand-sub">CRM Imobiliário</div>
          </div>
        </div>
        <NavContent route={route} go={goRoute} badge={{}} />
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <Avatar name={me.name} color={me.color} size={36} fontSize={12} />
            <div className="meta">
              <b>{me.name}</b>
              <span className="more">{me.role === 'gerente' ? 'Gerente' : 'Corretor'}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}
      <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">IP</div>
          <div>
            <div className="brand-name">ImobPortal</div>
            <div className="brand-sub">CRM Imobiliário</div>
          </div>
          <button className="mini-btn" style={{ color: '#fff', marginLeft: 'auto' }} onClick={() => setMobileOpen(false)}><Icon.x /></button>
        </div>
        <NavContent route={route} go={goRoute} badge={{}} />
      </div>

      <div className="main-area">
        <header className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setMobileOpen(true)}><Icon.menu /></button>
          <div className="topbar-title">{pageTitle || ''}</div>
          <div style={{ flex: 1 }} />
          <div className="topbar-search" ref={searchRef}>
            <Icon.search />
            <input placeholder="Buscar leads, imóveis, proprietários..." value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)} onFocus={() => setShowSearch(true)} />
            {showSearch && searchQ.trim() && (
              <div className="search-dropdown">
                {searching && <div className="loading-screen" style={{ padding: 20 }}><div className="spinner" /></div>}
                {!searching && searchRes && (() => {
                  const any = searchRes.clients.length + searchRes.properties.length + searchRes.owners.length + searchRes.tasks.length;
                  if (!any) return <div className="empty" style={{ padding: 22 }}><b>Sem resultados</b></div>;
                  return (
                    <>
                      {searchRes.clients.length > 0 && <div className="search-group-title">Leads</div>}
                      {searchRes.clients.map((c) => (
                        <div key={c.id} className="search-result" onClick={() => goRoute(`/leads?open=${c.id}`)}>
                          <Avatar name={c.name} color="#6366f1" size={28} fontSize={10} />
                          <div className="grow"><b>{c.name}</b><br /><span>{c.email || c.phone || 'Lead'}</span></div>
                        </div>
                      ))}
                      {searchRes.properties.length > 0 && <div className="search-group-title">Imóveis</div>}
                      {searchRes.properties.map((p) => (
                        <div key={p.id} className="search-result" onClick={() => goRoute(`/imoveis?open=${p.id}`)}>
                          <div className="list-ic" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><Icon.home /></div>
                          <div className="grow"><b>{p.title}</b><br /><span>{p.neighborhood} · {p.city}</span></div>
                        </div>
                      ))}
                      {searchRes.owners.length > 0 && <div className="search-group-title">Proprietários</div>}
                      {searchRes.owners.map((o) => (
                        <div key={o.id} className="search-result" onClick={() => goRoute(`/proprietarios?open=${o.id}`)}>
                          <div className="list-ic" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}><Icon.key /></div>
                          <div className="grow"><b>{o.name}</b></div>
                        </div>
                      ))}
                      {searchRes.tasks.length > 0 && <div className="search-group-title">Tarefas</div>}
                      {searchRes.tasks.map((t) => (
                        <div key={t.id} className="search-result" onClick={() => goRoute('/tarefas')}>
                          <div className="list-ic" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}><Icon.checkCircle /></div>
                          <div className="grow"><b>{t.title}</b><br /><span>{t.due_date || ''} {t.due_time || ''}</span></div>
                        </div>
                      ))}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
          <div style={{ position: 'relative' }} ref={notifRef}>
            <button className="icon-btn" onClick={() => { setShowNotif(!showNotif); }}>
              <Icon.bell />
              {notifUnread > 0 && <span className="dot" />}
            </button>
            {showNotif && (
              <div className="notif-panel">
                <div className="notif-head">
                  <b>Notificações</b>
                  <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Marcar todas como lidas</button>
                </div>
                <div className="notif-list">
                  {notifs.length === 0 && <div className="empty" style={{ padding: 24 }}><Icon.bell /><b>Nenhuma notificação</b></div>}
                  {notifs.map((n) => (
                    <div key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => { api.patch(`/notifications/${n.id}/read`).catch(() => {}); }}>
                      <div className="notif-ic" style={{ background: (NOTIF_COLORS[n.kind] || 'var(--primary)') + '1f', color: NOTIF_COLORS[n.kind] || 'var(--primary)' }}>
                        <Icon.bell />
                      </div>
                      <div className="grow">
                        <b>{n.title}</b>
                        {n.body && <p>{n.body}</p>}
                        <time>{timeAgo(n.created_at)}</time>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Avatar name={me.name} color={me.color} size={36} fontSize={12} />
        </header>

        <main className="content page-enter" key={route}>
          {children}
        </main>
      </div>

      {/* Bottom nav mobile */}
      <nav className="bottom-nav">
        {bottomNav.map((b) => {
          const IconC = Icon[b.icon];
          const active = route === b.route || (b.route !== '/' && route.startsWith(b.route));
          return (
            <a key={b.route} className={active ? 'active' : ''} onClick={() => go(b.route)}>
              <IconC />
              {b.label}
            </a>
          );
        })}
      </nav>
    </div>
  );
}
