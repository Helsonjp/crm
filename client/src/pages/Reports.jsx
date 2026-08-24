import { useState } from 'react';
import { api } from '../api.js';
import { useAsyncData } from '../components/context.jsx';
import { Icon } from '../components/icons.jsx';
import { fmtMoney, fmtDate, fmtNumber } from '../format.js';

const COLORS = { primary: '#6366f1', success: '#10b981', warning: '#f59e0b', danger: '#ef4444', info: '#0ea5e9', violet: '#8b5cf6' };

export default function Reports({ qs }) {
  const [period, setPeriod] = useState('30');
  const [tab, setTab] = useState('resumo');
  const [chart, setChart] = useState('line');
  const [viewChart, setViewChart] = useState('sales');

  const { data, loading } = useAsyncData(() => api.reports(`summary?period_days=${period}`), [period]);

  const fmt = (v) => fmtMoney(v);
  const rate = (p, t) => (t ? Math.round((p / t) * 100) : 0);

  const Tabs = [
    { key: 'resumo', label: 'Resumo geral', icon: 'chart' },
    { key: 'vendas', label: 'Vendas & aluguéis', icon: 'dollar' },
    { key: 'imoveis', label: 'Imóveis', icon: 'home' },
    { key: 'leads', label: 'Leads & clientes', icon: 'users' },
    { key: 'crm', label: 'Comissões & funil', icon: 'wallet' },
  ];

  const ChartSwitcher = (
    <div className="row" style={{ gap: 8 }}>
      {[['bar', 'Barra'], ['line', 'Linha']].map(([k, l]) => (
        <button key={k} className={`mini-btn ${chart === k ? 'active' : ''}`} onClick={() => setChart(k)}>{l}</button>
      ))}
    </div>
  );

  const funnel = data?.funnel || { lead: 0, proposta: 0, negocio_fechado: 0, perdido: 0 };
  const stages = [
    { key: 'lead', label: 'Leads', color: COLORS.info, value: funnel.lead },
    { key: 'proposta', label: 'Propostas', color: COLORS.warning, value: funnel.proposta },
    { key: 'negocio_fechado', label: 'Negócios fechados', color: COLORS.success, value: funnel.negocio_fechado },
    { key: 'perdido', label: 'Perdidos', color: COLORS.danger, value: funnel.perdido },
  ];

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Relatórios</div>
          <div className="page-desc">Visão geral do desempenho da sua imobiliária.</div>
        </div>
        <div className="page-actions">
          <select className="select" value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
            <option value="365">Últimos 12 meses</option>
          </select>
        </div>
      </div>

      <div className="filter-bar" style={{ gap: 0, padding: 0, background: 'none', border: 'none', marginBottom: 20 }}>
        {Tabs.map((t) => {
          const Ico = Icon[t.icon];
          return (
            <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              <Ico /> {t.label}
            </button>
          );
        })}
      </div>

      {loading && <div className="card"><div className="muted" style={{ padding: 40, textAlign: 'center' }}>Gerando relatório...</div></div>}

      {!loading && tab === 'resumo' && (
        <div>
          <div className="grid grid-4 mb-4">
            <StatCard label="Faturamento total" value={fmt((data?.total_revenue || 0))} icon={<Icon.dollar />} color={COLORS.primary} sub={`Vendas + aluguéis`} />
            <StatCard label="Comissões recebidas" value={fmt((data?.total_commissions || 0))} icon={<Icon.wallet />} color={COLORS.success} sub={`${rate(data?.commissioned_deals, data?.deals)}% dos negócios`} />
            <StatCard label="Vendas no período" value={(data?.sales_count || 0)} icon={<Icon.home />} color={COLORS.violet} sub={`${(data?.rentals_count || 0)} locações`} />
            <StatCard label="Leads novos" value={(data?.new_leads || 0)} icon={<Icon.users />} color={COLORS.info} sub={`${(data?.total_leads || 0)} na base`} />
          </div>

          <div className="grid grid-2">
            <div className="card">
              <div className="row-between mb-3">
                <div className="row" style={{ gap: 8 }}>
                  {[['sales', 'Vendas'], ['rentals', 'Locações']].map(([k, l]) => (
                    <button key={k} className={`mini-btn ${viewChart === k ? 'active' : ''}`} onClick={() => setViewChart(k)}>{l}</button>
                  ))}
                </div>
                {ChartSwitcher}
              </div>
              <div style={{ height: 260 }}>
                <MiniChart kind={viewChart} series={data?.series || { sales: [], rentals: [] }} chart={chart} />
              </div>
            </div>
            <div className="card">
              <div className="row-between mb-3">
                <div className="strong">Funil de vendas</div>
                <span className="small muted">{data?.funnel_period || ''}</span>
              </div>
              {stages.map((s, i) => (
                <div key={s.key} style={{ marginBottom: 14 }}>
                  <div className="row-between">
                    <div className="row" style={{ gap: 6 }}>
                      <span className="dot" style={{ background: s.color }} />
                      <span className="small" style={{ color: 'var(--text-2)' }}>{s.label}</span>
                    </div>
                    <b style={{ fontSize: 13 }}>{s.value}</b>
                  </div>
                  <div className="bar-track mt-1"><div className="bar-fill" style={{ width: `${Math.max(2, rate(s.value, funnel.lead))}%`, background: s.color }} /></div>
                </div>
              ))}
              <div className="tiny muted">Conversão lead → negócio fechado: <b>{rate(funnel.negocio_fechado, funnel.lead)}%</b></div>
            </div>
          </div>

          <div className="grid grid-3 mt-4">
            <div className="card">
              <div className="row-between mb-2"><div className="strong">Top imóveis</div><Icon.trendUp /></div>
              {data?.top_properties?.slice(0, 4).map((p, i) => (
                <div key={p.property_id || i} className="row-between py-1">
                  <span className="small muted" style={{ maxWidth: '60%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i + 1}. {p.title}</span>
                  <b style={{ fontSize: 12 }}>{fmt(p.revenue)}</b>
                </div>
              ))}
              {!data?.top_properties?.length && <div className="small muted">Sem dados no período.</div>}
            </div>
            <div className="card">
              <div className="row-between mb-2"><div className="strong">Top corretores</div><Icon.trophy /></div>
              {data?.top_agents?.slice(0, 4).map((a, i) => (
                <div key={a.user_id || i} className="row-between py-1">
                  <span className="small muted">{i + 1}. {a.name}</span>
                  <b style={{ fontSize: 12 }}>{fmt(a.commissions)}</b>
                </div>
              ))}
              {!data?.top_agents?.length && <div className="small muted">Sem dados no período.</div>}
            </div>
            <div className="card">
              <div className="row-between mb-2"><div className="strong">Canais de captação</div><Icon.megaphone /></div>
              {data?.top_channels?.slice(0, 4).map((c, i) => (
                <div key={i} className="row-between py-1">
                  <span className="small muted">{c.channel || '—'}</span>
                  <b style={{ fontSize: 12 }}>{c.count} leads</b>
                </div>
              ))}
              {!data?.top_channels?.length && <div className="small muted">Sem dados no período.</div>}
            </div>
          </div>
        </div>
      )}

      {!loading && tab === 'vendas' && (
        <div className="grid grid-3">
          <div className="card">
            <div className="strong mb-2">Totais</div>
            <Row l="Vendas" v={fmt(data?.sales_total || 0)} />
            <Row l="Locações" v={fmt(data?.rentals_total || 0)} />
            <Row l="Ticket médio (venda)" v={fmt(data?.avg_sale_value || 0)} />
            <Row l="Aluguel médio" v={fmt(data?.avg_rental_value || 0)} />
          </div>
          <div className="card">
            <div className="strong mb-2">Contratos</div>
            <Row l="Vendas" v={data?.sales_count || 0} />
            <Row l="Locações" v={data?.rentals_count || 0} />
            <Row l="Total de negócios" v={(data?.deals || 0)} />
            <Row l="Comissão média" v={fmt(data?.avg_commission || 0)} />
          </div>
          <div className="card">
            <div className="strong mb-2">Recebimento</div>
            <Row l="Comissões a receber" v={fmt(data?.commission_pending || 0)} />
            <Row l="Comissões recebidas" v={fmt(data?.commission_paid || 0)} />
            <Row l="Recebimento" v={`${rate(data?.commission_paid, (data?.commission_pending || 0) + (data?.commission_paid || 0))}%`} />
          </div>
        </div>
      )}

      {!loading && tab === 'imoveis' && (
        <div className="grid grid-3">
          <div className="card">
            <div className="strong mb-2">Portfólio</div>
            <Row l="Imóveis ativos" v={data?.active_properties || 0} />
            <Row l="Vendidos / alugados" v={data?.sold_properties || 0} />
            <Row l="Total" v={(data?.total_properties || 0)} />
          </div>
          <div className="card">
            <div className="strong mb-2">Por tipo</div>
            {data?.properties_by_type?.map((t) => <Row key={t.type} l={t.type} v={t.count} />)}
            {!data?.properties_by_type?.length && <div className="small muted">Sem dados.</div>}
          </div>
          <div className="card">
            <div className="strong mb-2">Por status</div>
            {data?.properties_by_status?.map((s) => <Row key={s.status} l={s.status} v={s.count} />)}
            {!data?.properties_by_status?.length && <div className="small muted">Sem dados.</div>}
          </div>
        </div>
      )}

      {!loading && tab === 'leads' && (
        <div className="grid grid-3">
          <div className="card">
            <div className="strong mb-2">Leads</div>
            <Row l="Novos no período" v={data?.new_leads || 0} />
            <Row l="Total na base" v={data?.total_leads || 0} />
            <Row l="Taxa de conversão" v={`${rate(data?.converted_leads, data?.new_leads)}%`} />
          </div>
          <div className="card">
            <div className="strong mb-2">Por origem</div>
            {data?.leads_by_channel?.map((c) => <Row key={c.channel} l={c.channel} v={c.count} />)}
            {!data?.leads_by_channel?.length && <div className="small muted">Sem dados.</div>}
          </div>
          <div className="card">
            <div className="strong mb-2">Novos clientes</div>
            <Row l="Clientes (venda)" v={data?.buyer_clients || 0} />
            <Row l="Clientes (locação)" v={data?.rental_clients || 0} />
            <Row l="Proprietários" v={data?.owner_clients || 0} />
          </div>
        </div>
      )}

      {!loading && tab === 'crm' && (
        <div className="grid grid-3">
          <div className="card">
            <div className="strong mb-2">Comissões</div>
            <Row l="Valor a receber" v={fmt(data?.commission_pending || 0)} />
            <Row l="Valor recebido" v={fmt(data?.commission_paid || 0)} />
            <Row l="Comissão média" v={fmt(data?.avg_commission || 0)} />
          </div>
          <div className="card">
            <div className="strong mb-2">Funil</div>
            {stages.map((s) => <Row key={s.key} l={s.label} v={s.value} />)}
          </div>
          <div className="card">
            <div className="strong mb-2">Produtividade</div>
            <Row l="Visitas ao site" v={fmtNumber(data?.site_visits || 0)} />
            <Row l="Propostas enviadas" v={data?.proposals || 0} />
            <Row l="Taxa de conversão" v={`${rate(funnel.negocio_fechado, funnel.proposta)}%`} />
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ l, v }) {
  return (
    <div className="row-between py-1">
      <span className="small muted">{l}</span>
      <b style={{ fontSize: 13 }}>{v}</b>
    </div>
  );
}

function StatCard({ label, value, icon, color, sub }) {
  return (
    <div className="stat-card">
      <div className="row-between">
        <span className="small muted">{label}</span>
        <div className="list-ic" style={{ background: color + '1f', color }}>{icon}</div>
      </div>
      <div className="stat-value mt-1">{value}</div>
      {sub && <div className="tiny muted mt-1">{sub}</div>}
    </div>
  );
}

function MiniChart({ kind, series, chart }) {
  const labels = series.labels || [];
  const values = series[kind] || [];
  if (!values.length) return <div className="muted" style={{ height: '100%', display: 'grid', placeItems: 'center' }}>Sem dados no período.</div>;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);

  if (chart === 'bar') {
    return (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: '100%', paddingTop: 10 }}>
        {values.map((v, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
            <div className="tiny muted" style={{ marginBottom: 4 }}>{fmtMoney(v, 0)}</div>
            <div style={{ width: '100%', maxWidth: 40, borderRadius: '8px 8px 0 0', background: kind === 'sales' ? COLORS.primary : COLORS.success, height: `${Math.max(4, (v / max) * 100)}%`, minHeight: 8 }} />
            <div className="tiny muted mt-1">{labels[i]}</div>
          </div>
        ))}
      </div>
    );
  }
  const W = 100;
  const H = 100;
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = labels.length > 1 ? (i / (values.length - 1)) * W : W / 2;
    const y = H - ((v - min) / range) * H;
    return `${x},${y}`;
  }).join(' ');
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
        {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" y1={H * g} x2={W} y2={H * g} stroke="var(--border)" strokeWidth="0.3" strokeDasharray="1 2" />)}
        <polyline points={pts} fill="none" stroke={kind === 'sales' ? COLORS.primary : COLORS.success} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        {pts.split(' ').map((p, i) => <circle key={i} cx={p.split(',')[0]} cy={p.split(',')[1]} r="1.2" fill={kind === 'sales' ? COLORS.primary : COLORS.success} />)}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', position: 'absolute', bottom: -18, left: 0, right: 0 }}>
        {labels.map((l, i) => <span key={i} className="tiny muted">{l}</span>)}
      </div>
    </div>
  );
}
