import { useState, useMemo } from 'react';
import { api } from '../api.js';
import { useAsyncData, useToast, useApp } from '../components/context.jsx';
import { Avatar, Loading, Badge } from '../components/ui.jsx';
import { Icon } from '../components/icons.jsx';
import ClientDrawer from '../components/ClientDrawer.jsx';
import { LEAD_STATUSES, LEAD_STATUS_MAP, CLIENT_TYPE_MAP, SOURCE_MAP } from '../constants.js';
import { fmtMoney } from '../format.js';

export default function Pipeline({ qs }) {
  const { data, loading, reload } = useAsyncData(() => api.clients('?limit=200'), []);
  const toast = useToast();
  const { users } = useApp();
  const [draggingId, setDraggingId] = useState(null);
  const [overCol, setOverCol] = useState(null);
  const [openClient, setOpenClient] = useState(null);
  const [filterUser, setFilterUser] = useState('');

  const leads = useMemo(() => {
    if (!data) return [];
    return filterUser ? data.data.filter((c) => String(c.assigned_to) === String(filterUser)) : data.data;
  }, [data, filterUser]);

  const columns = LEAD_STATUSES.map((s) => ({
    ...s,
    items: leads.filter((l) => l.status === s.value),
  }));

  const onDrop = async (status) => {
    if (!draggingId) return;
    const lead = leads.find((l) => l.id === draggingId);
    if (lead && lead.status !== status) {
      try {
        await api.patch(`/clients/${draggingId}`, { status });
        toast.success(`${lead.name} movido para ${LEAD_STATUS_MAP[status]?.label}`);
        reload();
      } catch (e) {
        toast.error(e.message);
      }
    }
    setDraggingId(null);
    setOverCol(null);
  };

  const budgetLabel = (l) => {
    if (l.budget_min && l.budget_max) return `R$ ${fmtShort(l.budget_min)}–${fmtShort(l.budget_max)}`;
    if (l.budget_min) return `a partir de R$ ${fmtShort(l.budget_min)}`;
    if (l.budget_max) return `até R$ ${fmtShort(l.budget_max)}`;
    return null;
  };

  if (loading) return <Loading />;

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Funil de vendas</div>
          <div className="page-desc">Arraste os leads entre as etapas para atualizar o status.</div>
        </div>
        <div className="page-actions">
          <select className="select" value={filterUser} onChange={(e) => setFilterUser(e.target.value)}>
            <option value="">Todos os corretores</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
      </div>

      <div className="kanban">
        {columns.map((col) => (
          <div
            key={col.value}
            className="kanban-col"
            onDragOver={(e) => { e.preventDefault(); setOverCol(col.value); }}
            onDragLeave={(e) => { if (e.currentTarget === e.target) setOverCol(null); }}
            onDrop={(e) => { e.preventDefault(); onDrop(col.value); }}
            style={overCol === col.value ? { borderColor: col.color, boxShadow: `0 0 0 2px ${col.color}22` } : {}}
          >
            <div className="kanban-head" style={{ color: col.color }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: col.color, display: 'inline-block' }} />
              {col.label}
              <span className="kanban-count">{col.items.length}</span>
            </div>
            <div className="kanban-body">
              {col.items.map((l) => (
                <div
                  key={l.id}
                  className={`k-card ${draggingId === l.id ? 'dragging' : ''}`}
                  draggable
                  onDragStart={(e) => { e.dataTransfer.setData('text/plain', String(l.id)); setDraggingId(l.id); }}
                  onDragEnd={() => { setDraggingId(null); setOverCol(null); }}
                  onClick={() => setOpenClient(l.id)}
                >
                  <div className="row-between" style={{ alignItems: 'flex-start', gap: 8 }}>
                    <div className="k-title">{l.name}</div>
                    <span className="tiny strong" style={{ color: l.score >= 75 ? 'var(--success)' : l.score >= 45 ? 'var(--warning)' : 'var(--danger)' }}>{l.score}</span>
                  </div>
                  <div className="k-sub"><Icon.mapPin /> {l.region || (l.interest_type ? capitalize(l.interest_type) : '—')}</div>
                  {budgetLabel(l) && <div className="k-sub" style={{ color: 'var(--primary)', fontWeight: 600 }}>{budgetLabel(l)}</div>}
                  <div className="k-foot">
                    <Avatar name={l.name} color="#6366f1" size={22} fontSize={9} />
                    <span className="tiny muted grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {CLIENT_TYPE_MAP[l.type]?.label} · {SOURCE_MAP[l.source]?.label || '—'}
                    </span>
                    {l.won_badge && <Badge label="Ganho" color="var(--success)" />}
                  </div>
                </div>
              ))}
              {col.items.length === 0 && <div className="empty" style={{ padding: 20 }}><Icon.list /><span className="tiny">Arraste leads para cá</span></div>}
            </div>
          </div>
        ))}
      </div>

      <ClientDrawer clientId={openClient} onClose={() => setOpenClient(null)} onSaved={reload} />
    </div>
  );
}

function fmtShort(v) {
  return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
}
function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
