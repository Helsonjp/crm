import { useEffect } from 'react';
import { Icon } from './icons.jsx';
import { initials } from '../format.js';

export function Badge({ label, color, dot }) {
  return (
    <span className="badge" style={{ color, background: color + '1a' }}>
      {dot && <span className="b-dot" />}
      {label}
    </span>
  );
}

export function BadgeFromMap({ value, map, fallback = value }) {
  const m = map[value];
  if (!m) return <Badge label={fallback || value} color="#64748b" />;
  return <Badge label={m.label} color={m.color} dot />;
}

export function Avatar({ name, color, size = 38, fontSize = 13 }) {
  return (
    <div className="avatar" style={{ background: color || '#6366f1', width: size, height: size, fontSize }}>
      {initials(name)}
    </div>
  );
}

export function Card({ title, icon, action, children, className = '', bodyClass = '', pad }) {
  return (
    <div className={`card ${className}`}>
      {title && (
        <div className="card-head">
          <div className="card-title">{icon && <>{icon}</>}{title}</div>
          {action}
        </div>
      )}
      <div className={pad === false ? '' : `card-body ${bodyClass}`}>{children}</div>
    </div>
  );
}

export function StatCard({ label, value, icon, color = 'var(--primary)', delta, deltaDir, sub }) {
  const bg = {
    'var(--primary)': 'var(--primary-soft)',
    'var(--success)': 'var(--success-soft)',
    'var(--warning)': 'var(--warning-soft)',
    'var(--danger)': 'var(--danger-soft)',
    'var(--info)': 'var(--info-soft)',
    'var(--violet)': 'var(--violet-soft)',
  };
  return (
    <div className="card stat-card">
      <div className="head">
        <div>
          <div className="label">{label}</div>
          <div className="value">{value}</div>
          {delta != null && (
            <span className="delta" style={{ color: deltaDir === 'down' ? 'var(--danger)' : 'var(--success)' }}>
              {deltaDir === 'down' ? <Icon.trendDown /> : <Icon.trendUp />}{delta}
            </span>
          )}
          {sub && <div className="small muted mt-1">{sub}</div>}
        </div>
        {icon && (
          <div className="icon" style={{ background: bg[color] || 'var(--primary-soft)', color }}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title = 'Nada por aqui', desc = 'Adicione um registro para começar.', icon = 'list' }) {
  const Ico = Icon[icon] || Icon.list;
  return (
    <div className="empty">
      <Ico />
      <b>{title}</b>
      <p>{desc}</p>
    </div>
  );
}

export function Loading({ label = 'Carregando...' }) {
  return (
    <div className="loading-screen">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '14px 18px' }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 26 }} />
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, size }) {
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [open]);
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal ${size === 'lg' ? 'modal-lg' : ''}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="mini-btn" onClick={onClose}><Icon.x /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, children, footer, width = 520 }) {
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [open]);
  if (!open) return null;
  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer" style={{ width }}>
        <div className="drawer-head">
          <h3>{title}</h3>
          <button className="mini-btn" onClick={onClose}><Icon.x /></button>
        </div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="drawer-foot">{footer}</div>}
      </div>
    </>
  );
}

export function Field({ label, children, hint, full, required }) {
  return (
    <div className={`field ${full ? 'form-full' : ''}`}>
      {label && <label>{label}{required && <span className="text-danger"> *</span>}</label>}
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button key={t.value} className={`tab ${active === t.value ? 'active' : ''}`} onClick={() => onChange(t.value)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Pagination({ page, total, limit, onChange }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="pagination">
      <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}><Icon.chevronLeft /></button>
      <span className="page-info">Página {page} de {pages} · {total} registros</span>
      <button className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}><Icon.chevronRight /></button>
    </div>
  );
}

export function ScoreRing({ value }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  const color = v >= 75 ? 'var(--success)' : v >= 45 ? 'var(--warning)' : 'var(--danger)';
  const r = 19;
  const c = 2 * Math.PI * r;
  return (
    <div className="score-ring" style={{ width: 46, height: 46 }} title={`Score ${v}`}>
      <svg width="46" height="46">
        <circle cx="23" cy="23" r={r} stroke="var(--surface-2)" strokeWidth="5" fill="none" />
        <circle cx="23" cy="23" r={r} stroke={color} strokeWidth="5" fill="none" strokeDasharray={`${(c * v) / 100} ${c}`} strokeLinecap="round" />
      </svg>
      <div className="score-val" style={{ color }}>{v}</div>
    </div>
  );
}

export function SourceLabel({ source }) {
  const map = { site: 'Site', portal: 'Portal', google: 'Google', instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', indicacao: 'Indicação', campanha: 'Campanha', telefone: 'Telefone', outro: 'Outro' };
  return <span className="pill" style={{ background: 'var(--surface-2)', color: 'var(--text-2)' }}>{map[source] || source || '—'}</span>;
}
