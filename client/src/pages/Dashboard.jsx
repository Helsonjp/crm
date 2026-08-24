import { useState } from 'react';
import { api } from '../api.js';
import { useAsyncData, useApp, useToast } from '../components/context.jsx';
import { StatCard, Card, EmptyState, SkeletonRows, Badge, Avatar, ScoreRing } from '../components/ui.jsx';
import { BarChart, DonutChart, HBarChart } from '../components/charts.jsx';
import { Icon } from '../components/icons.jsx';
import { fmtMoney, fmtDateTime, timeAgo, initials } from '../format.js';
import { LEAD_STATUSES, LEAD_STATUS_MAP, PROPERTY_TYPE_MAP, PROPERTY_STATUS_MAP, SOURCE_MAP } from '../constants.js';
import ClientDrawer from '../components/ClientDrawer.jsx';

export default function Dashboard({ go }) {
  const { data, loading, error, reload } = useAsyncData(() => api.dashboard(), []);
  const toast = useToast();
  const { users } = useApp();
  const [openClient, setOpenClient] = useState(null);

  if (loading) return <div className="grid grid-4"><SkeletonRows rows={3} /></div>;
  if (error) return <div className="card card-pad text-danger">Erro ao carregar dashboard: {error.message}</div>;
  if (!data) return null;

  const k = data.kpis;
  const propertyTypeData = data.propertyByType.map((p) => ({ label: PROPERTY_TYPE_MAP[p.type]?.label || p.type, value: p.c }));
  const propertyStatusRows = data.propertyByStatus.map((p) => ({ label: PROPERTY_STATUS_MAP[p.status]?.label || p.status, value: p.c, color: PROPERTY_STATUS_MAP[p.status]?.color || '#6366f1' }));
  const sourceRows = data.leadsBySource.map((s) => ({ label: SOURCE_MAP[s.source]?.label || s.source, value: s.c }));
  const pipelineSegs = LEAD_STATUSES.filter((s) => s.value !== 'perdido').map((s) => ({ label: s.label, value: data.pipeline[s.value] || 0, color: s.color }));
  const monthLabels = data.monthly.map((m) => m.month.slice(5) + '/' + m.month.slice(2, 4));

  const quickActions = [
    { label: 'Novo lead', icon: 'users', route: '/leads?new=1', color: '#6366f1', bg: 'var(--primary-soft)' },
    { label: 'Novo imóvel', icon: 'home', route: '/imoveis?new=1', color: '#0ea5e9', bg: 'var(--info-soft)' },
    { label: 'Agendar visita', icon: 'calendar', route: '/visitas?new=1', color: '#8b5cf6', bg: 'var(--violet-soft)' },
    { label: 'Nova tarefa', icon: 'checkCircle', route: '/tarefas?new=1', color: '#10b981', bg: 'var(--success-soft)' },
  ];

  return (
    <div>
      {/* Greeting + quick actions */}
      <div className="page-head">
        <div>
          <div className="page-title">Visão geral</div>
          <div className="page-desc">Acompanhe o desempenho da sua imobiliária em tempo real.</div>
        </div>
        <div className="page-actions">
          {quickActions.map((a) => {
            const IconC = Icon[a.icon];
            return <button key={a.label} className="btn btn-outline" onClick={() => go(a.route)}><IconC />{a.label}</button>;
          })}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-4 mb-4">
        <StatCard label="Leads ativos" value={k.activeLeads} icon={<Icon.users />} color="var(--primary)" sub={`${k.totalLeads} no total · ${k.conversionRate}% conversão`} />
        <StatCard label="Imóveis disponíveis" value={k.properties} icon={<Icon.home />} color="var(--info)" sub={`${k.totalProperties} imóveis na carteira`} />
        <StatCard label="A receber" value={fmtMoney(k.commissionsToReceive)} icon={<Icon.wallet />} color="var(--warning)" sub={`${k.commissionPendingCount} comissões pendentes`} />
        <StatCard label="Tarefas em aberto" value={k.tasksOpen} icon={<Icon.checkCircle />} color="var(--success)" sub={`${k.tasksDueToday} para hoje · ${k.tasksOverdue} atrasadas`} />
      </div>

      <div className="grid mb-4" style={{ gridTemplateColumns: '1.6fr 1fr' }}>
        {/* Funnel chart */}
        <Card title="Funil de vendas" icon={<Icon.kanban />} action={<span className="tiny muted">{k.wonLeads} vendas fechadas</span>}>
          <div style={{ display: 'flex', gap: 8 }}>
            {data.funnel.map((f) => {
              const meta = LEAD_STATUS_MAP[f.status];
              const width = Math.max(6, (f.count / Math.max(...data.funnel.map((x) => x.count), 1)) * 100);
              return (
                <div key={f.status} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: `${width}%`, background: meta.color, borderRadius: 8, height: `${Math.max(10, f.count * 7)}px`, minHeight: 10, transition: 'all .4s' }} title={`${meta.label}: ${f.count}`} />
                  <div style={{ textAlign: 'center' }}>
                    <div className="strong" style={{ fontSize: 13 }}>{f.count}</div>
                    <div className="tiny muted">{meta.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Pipeline donut */}
        <Card title="Distribuição no funil" icon={<Icon.chart />}>
          <DonutChart segments={pipelineSegs} centerValue={k.activeLeads} centerLabel="leads ativos" />
          <div className="row flex-wrap" style={{ justifyContent: 'center', marginTop: 12, gap: 10 }}>
            {pipelineSegs.filter((s) => s.value > 0).map((s) => (
              <span key={s.label} className="tiny" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-2)' }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />{s.label}: {s.value}
              </span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid mb-4" style={{ gridTemplateColumns: '1.6fr 1fr' }}>
        {/* Leads monthly */}
        <Card title="Novos leads por mês" icon={<Icon.trendUp />}>
          <BarChart data={data.monthly.map((m) => m.c)} labels={monthLabels} color="var(--primary)" height={190} />
        </Card>

        {/* Sources */}
        <Card title="Leads por origem" icon={<Icon.grid />}>
          <HBarChart rows={sourceRows.slice(0, 6)} color="var(--info)" />
        </Card>
      </div>

      <div className="grid mb-4" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        {/* Upcoming visits */}
        <Card title="Próximas visitas" icon={<Icon.calendar />} action={<button className="btn btn-ghost btn-sm" onClick={() => go('/visitas')}>Ver todas</button>}>
          {data.upcomingVisits.length === 0 && <EmptyState title="Sem visitas" />}
          {data.upcomingVisits.map((v) => (
            <div key={v.id} className="list-item">
              <div className="list-ic" style={{ background: 'var(--violet-soft)', color: 'var(--violet)' }}><Icon.calendar /></div>
              <div className="list-main">
                <b>{v.client_name}</b>
                <span>{v.property_title}</span>
              </div>
              <div className="small muted" style={{ textAlign: 'right' }}>{fmtDateTime(v.scheduled_at)}</div>
            </div>
          ))}
        </Card>

        {/* Upcoming tasks */}
        <Card title="Próximas tarefas" icon={<Icon.checkCircle />} action={<button className="btn btn-ghost btn-sm" onClick={() => go('/tarefas')}>Ver todas</button>}>
          {data.upcomingTasks.length === 0 && <EmptyState title="Sem tarefas" />}
          {data.upcomingTasks.map((t) => (
            <div key={t.id} className="list-item">
              <div className="list-ic" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}><Icon.checkCircle /></div>
              <div className="list-main">
                <b>{t.title}</b>
                <span>{t.client_name || 'Geral'}</span>
              </div>
              <div className="small muted" style={{ textAlign: 'right' }}>{t.due_date ? new Date(t.due_date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : ''}</div>
            </div>
          ))}
        </Card>

        {/* Team performance */}
        <Card title="Desempenho do time" icon={<Icon.users />} action={<button className="btn btn-ghost btn-sm" onClick={() => go('/relatorios')}>Relatórios</button>}>
          {data.teamPerformance.map((u) => (
            <div key={u.id} className="list-item">
              <Avatar name={u.name} color={u.color} size={32} fontSize={11} />
              <div className="list-main">
                <b>{u.name}</b>
                <span>{u.total_leads} leads · {u.won_leads} vendas</span>
              </div>
              <div className="strong" style={{ color: 'var(--success)' }}>{fmtMoney(u.commission_total, 0)}</div>
            </div>
          ))}
        </Card>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {/* Recent activity */}
        <Card title="Atividade recente" icon={<Icon.refresh />}>
          <div className="act-list">
            {data.recentActivities.map((a, i) => {
              const icons = { criado: 'sparkles', atualizado: 'refresh', status: 'arrowsUpDown', visita: 'calendar', proposta: 'briefcase', tarefa: 'checkCircle', documento: 'file', mensagem: 'mail', comentario: 'pencil' };
              const colors = { criado: '#6366f1', atualizado: '#0ea5e9', status: '#f97316', visita: '#8b5cf6', proposta: '#f59e0b', tarefa: '#10b981', documento: '#64748b', mensagem: '#0ea5e9', comentario: '#64748b' };
              const IconC = Icon[icons[a.kind]] || Icon.sparkles;
              const color = colors[a.kind] || '#64748b';
              return (
                <div className="act-item" key={a.id}>
                  <div className="act-rail">
                    <div className="act-ic" style={{ background: color + '1f', color }}><IconC /></div>
                    {i < data.recentActivities.length - 1 && <div className="act-line" />}
                  </div>
                  <div className="act-body"><p>{a.description}</p><time>{timeAgo(a.created_at)}</time></div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Recent leads */}
        <Card title="Leads recentes" icon={<Icon.users />} action={<button className="btn btn-ghost btn-sm" onClick={() => go('/leads')}>Ver todos</button>}>
          {data.recentLeads.map((c) => (
            <div key={c.id} className="list-item" style={{ cursor: 'pointer' }} onClick={() => setOpenClient(c.id)}>
              <Avatar name={c.name} color={c.assigned_color || '#6366f1'} size={34} fontSize={12} />
              <div className="list-main">
                <b>{c.name}</b>
                <span>{SOURCE_MAP[c.source]?.label || c.source || '—'} · {c.assigned_name || 'sem responsável'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ScoreRing value={c.score} />
                <Badge label={LEAD_STATUS_MAP[c.status]?.label || c.status} color={LEAD_STATUS_MAP[c.status]?.color || '#64748b'} />
              </div>
            </div>
          ))}
        </Card>
      </div>

      <ClientDrawer clientId={openClient} onClose={() => setOpenClient(null)} onSaved={reload} />
    </div>
  );
}
