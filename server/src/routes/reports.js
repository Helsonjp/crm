import { Router } from 'express';
import { db, todayIso } from '../db.js';

export function reportsRouter() {
  const r = Router();

  r.get('/summary', (req, res) => {
    const days = Math.min(parseInt(req.query.period_days, 10) || 30, 365);
    const fromDate = new Date(Date.now() - (days - 1) * 86400000);
    const from = new Date(fromDate.getTime() - fromDate.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    const labels = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      labels.push(`${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    const salesByDay = db.prepare("SELECT substr(created_at,1,10) AS day, COUNT(*) AS c FROM proposals WHERE kind = 'compra' AND substr(created_at,1,10) >= ? GROUP BY day").all(from);
    const rentalsByDay = db.prepare("SELECT substr(created_at,1,10) AS day, COUNT(*) AS c FROM proposals WHERE kind = 'locacao' AND substr(created_at,1,10) >= ? GROUP BY day").all(from);
    const fmtDay = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
    const salesMap = {}, rentalsMap = {};
    for (const row of salesByDay) salesMap[fmtDay(row.day)] = row.c;
    for (const row of rentalsByDay) rentalsMap[fmtDay(row.day)] = row.c;

    const revenue = db.prepare("SELECT COALESCE(SUM(amount),0) AS s FROM commissions WHERE status IN ('a_receber','recebida') AND substr(created_at,1,10) >= ?").get(from).s;
    const commPaid = db.prepare("SELECT COALESCE(SUM(amount),0) AS s FROM commissions WHERE status = 'recebida' AND substr(created_at,1,10) >= ?").get(from).s;
    const commPending = db.prepare("SELECT COALESCE(SUM(amount),0) AS s FROM commissions WHERE status = 'a_receber' AND substr(created_at,1,10) >= ?").get(from).s;

    const salesCount = db.prepare("SELECT COUNT(*) AS c FROM proposals WHERE kind = 'compra' AND substr(created_at,1,10) >= ?").get(from).c;
    const rentalsCount = db.prepare("SELECT COUNT(*) AS c FROM proposals WHERE kind = 'locacao' AND substr(created_at,1,10) >= ?").get(from).c;
    const proposalsCount = db.prepare("SELECT COUNT(*) AS c FROM proposals WHERE substr(created_at,1,10) >= ?").get(from).c;
    const deals = db.prepare("SELECT COUNT(*) AS c FROM proposals WHERE status IN ('aceita','em_analise') AND substr(created_at,1,10) >= ?").get(from).c;
    const commissioned = db.prepare("SELECT COUNT(*) AS c FROM commissions WHERE substr(created_at,1,10) >= ?").get(from).c;

    const newLeads = db.prepare("SELECT COUNT(*) AS c FROM clients WHERE substr(created_at,1,10) >= ?").get(from).c;
    const totalLeads = db.prepare('SELECT COUNT(*) AS c FROM clients').get().c;
    const convertedLeads = db.prepare("SELECT COUNT(*) AS c FROM clients WHERE status = 'ganho' AND substr(created_at,1,10) >= ?").get(from).c;

    const avgSale = db.prepare("SELECT AVG(amount) AS v FROM proposals WHERE kind = 'compra' AND substr(created_at,1,10) >= ?").get(from).v || 0;
    const avgRent = db.prepare("SELECT AVG(monthly_rent) AS v FROM proposals WHERE kind = 'locacao' AND monthly_rent IS NOT NULL AND substr(created_at,1,10) >= ?").get(from).v || 0;
    const avgComm = db.prepare("SELECT AVG(amount) AS v FROM commissions WHERE substr(created_at,1,10) >= ?").get(from).v || 0;

    const stageRows = db.prepare('SELECT status, COUNT(*) AS c FROM clients GROUP BY status').all();
    const stageMap = {};
    for (const row of stageRows) stageMap[row.status] = row.c;
    const funnel = {
      lead: (stageMap.novo || 0) + (stageMap.contatado || 0) + (stageMap.qualificado || 0),
      proposta: stageMap.proposta || 0,
      negocio_fechado: (stageMap.ganho || 0) + (stageMap.negociacao || 0),
      perdido: stageMap.perdido || 0,
    };

    const topProperties = db.prepare(`
      SELECT p.id AS property_id, p.title, SUM(pr.amount) AS revenue
      FROM proposals pr LEFT JOIN properties p ON pr.property_id = p.id
      WHERE substr(pr.created_at,1,10) >= ? AND p.id IS NOT NULL
      GROUP BY p.id ORDER BY revenue DESC LIMIT 5`).all(from);

    const topAgents = db.prepare(`
      SELECT u.id AS user_id, u.name, COALESCE(SUM(cm.amount),0) AS commissions
      FROM commissions cm LEFT JOIN users u ON cm.user_id = u.id
      WHERE substr(cm.created_at,1,10) >= ?
      GROUP BY cm.user_id ORDER BY commissions DESC LIMIT 5`).all(from);

    const topChannels = db.prepare("SELECT source AS channel, COUNT(*) AS count FROM clients WHERE source IS NOT NULL AND substr(created_at,1,10) >= ? GROUP BY source ORDER BY count DESC LIMIT 5").all(from);

    const byType = db.prepare('SELECT type, COUNT(*) AS count FROM properties GROUP BY type ORDER BY count DESC').all();
    const byStatus = db.prepare('SELECT status, COUNT(*) AS count FROM properties GROUP BY status').all();
    const activeProps = db.prepare("SELECT COUNT(*) AS c FROM properties WHERE status IN ('disponivel','reservado')").get().c;
    const soldProps = db.prepare("SELECT COUNT(*) AS c FROM properties WHERE status IN ('vendido','alugado')").get().c;
    const totalProps = db.prepare('SELECT COUNT(*) AS c FROM properties').get().c;

    const leadsByChannel = db.prepare("SELECT source AS channel, COUNT(*) AS count FROM clients WHERE source IS NOT NULL AND substr(created_at,1,10) >= ? GROUP BY source ORDER BY count DESC").all(from);
    const buyerClients = db.prepare("SELECT COUNT(*) AS c FROM clients WHERE type = 'comprador'").get().c;
    const rentalClients = db.prepare("SELECT COUNT(*) AS c FROM clients WHERE type = 'locatario'").get().c;
    const ownerClients = db.prepare("SELECT COUNT(*) AS c FROM clients WHERE type = 'vendedor'").get().c;

    const siteVisitsSetting = db.prepare("SELECT value FROM settings WHERE key = 'site_visits'").get();
    const siteVisits = siteVisitsSetting ? Number(siteVisitsSetting.value) : 0;

    res.json({
      labels,
      series: {
        labels,
        sales: labels.map((l) => salesMap[l] || 0),
        rentals: labels.map((l) => rentalsMap[l] || 0),
      },
      funnel,
      funnel_period: `Últimos ${days} dias`,
      total_revenue: revenue,
      total_commissions: commPaid,
      commission_paid: commPaid,
      commission_pending: commPending,
      avg_commission: avgComm,
      commissioned_deals: commissioned,
      deals,
      sales_count: salesCount,
      rentals_count: rentalsCount,
      proposals: proposalsCount,
      sales_total: revenue,
      rentals_total: 0,
      avg_sale_value: avgSale,
      avg_rental_value: avgRent,
      new_leads: newLeads,
      total_leads: totalLeads,
      converted_leads: convertedLeads,
      top_properties: topProperties,
      top_agents: topAgents,
      top_channels: topChannels,
      properties_by_type: byType,
      properties_by_status: byStatus,
      active_properties: activeProps,
      sold_properties: soldProps,
      total_properties: totalProps,
      leads_by_channel: leadsByChannel,
      buyer_clients: buyerClients,
      rental_clients: rentalClients,
      owner_clients: ownerClients,
      site_visits: siteVisits,
    });
  });

  r.get('/overview', (req, res) => {
    const last12 = Array.from({ length: 12 }, (_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - (11 - i));
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });

    const leadsByMonth = db.prepare("SELECT substr(created_at,1,7) AS month, COUNT(*) AS c FROM clients GROUP BY month").all();
    const leadsMap = {};
    for (const row of leadsByMonth) leadsMap[row.month] = row.c;

    const dealsByMonth = db.prepare("SELECT substr(created_at,1,7) AS month, COUNT(*) AS c, SUM(amount) AS total FROM proposals WHERE status IN ('aceita','em_analise') GROUP BY month").all();
    const dealsMap = {};
    for (const row of dealsByMonth) dealsMap[row.month] = row.c;
    const valueMap = {};
    for (const row of dealsByMonth) valueMap[row.month] = row.total;

    const revenueByMonth = db.prepare("SELECT substr(created_at,1,7) AS month, SUM(amount) AS total FROM commissions WHERE status IN ('a_receber','recebida') GROUP BY month").all();
    const revenueMap = {};
    for (const row of revenueByMonth) revenueMap[row.month] = row.total;

    res.json({
      labels: last12,
      leads: last12.map((m) => leadsMap[m] || 0),
      deals: last12.map((m) => dealsMap[m] || 0),
      dealValues: last12.map((m) => valueMap[m] || 0),
      revenues: last12.map((m) => revenueMap[m] || 0),
    });
  });

  r.get('/pipeline', (req, res) => {
    const stages = ['novo', 'contatado', 'qualificado', 'proposta', 'negociacao', 'ganho', 'perdido'];
    const rows = db.prepare("SELECT status, COUNT(*) AS c FROM clients GROUP BY status").all();
    const map = {};
    for (const row of rows) map[row.status] = row.c;
    const total = stages.reduce((s, st) => s + (map[st] || 0), 0);
    res.json({
      stages: stages.map((st) => ({
        status: st,
        count: map[st] || 0,
        percent: total ? Math.round(((map[st] || 0) / total) * 100) : 0,
      })),
    });
  });

  r.get('/sources', (req, res) => {
    const rows = db.prepare("SELECT source, COUNT(*) AS c FROM clients WHERE source IS NOT NULL GROUP BY source ORDER BY c DESC").all();
    const total = rows.reduce((s, r) => s + r.c, 0);
    const conversion = rows.map((r) => {
      const won = db.prepare("SELECT COUNT(*) AS c FROM clients WHERE source = ? AND status = 'ganho'").get(r.source).c;
      return { ...r, conversion_rate: r.c ? Math.round((won / r.c) * 1000) / 10 : 0 };
    });
    res.json({ data: conversion, total });
  });

  r.get('/properties', (req, res) => {
    const byType = db.prepare('SELECT type, COUNT(*) AS c FROM properties GROUP BY type ORDER BY c DESC').all();
    const byStatus = db.prepare('SELECT status, COUNT(*) AS c FROM properties GROUP BY status').all();
    const byCity = db.prepare('SELECT city, COUNT(*) AS c FROM properties GROUP BY city ORDER BY c DESC LIMIT 8').all();
    const avgPrices = db.prepare(`
      SELECT
        AVG(price_sale) AS avg_sale,
        AVG(price_rent) AS avg_rent,
        AVG(area) AS avg_area
      FROM properties`).get();
    res.json({ byType, byStatus, byCity, avgPrices });
  });

  r.get('/performance', (req, res) => {
    const agents = db.prepare(`
      SELECT u.id, u.name, u.color,
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id) AS leads,
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id AND c.status = 'ganho') AS won,
        (SELECT COUNT(*) FROM proposals p JOIN clients c ON p.client_id = c.id WHERE c.assigned_to = u.id AND p.status IN ('aceita','em_analise')) AS deals,
        (SELECT COALESCE(SUM(p.amount),0) FROM proposals p JOIN clients c ON p.client_id = c.id WHERE c.assigned_to = u.id AND p.status = 'aceita') AS deal_value,
        (SELECT COALESCE(SUM(cm.amount),0) FROM commissions cm WHERE cm.user_id = u.id AND cm.status IN ('a_receber','recebida')) AS commissions
      FROM users u WHERE u.active = 1 ORDER BY commissions DESC`).all();
    res.json({ data: agents });
  });

  r.get('/finance', (req, res) => {
    const byStatus = db.prepare("SELECT status, COUNT(*) AS c, COALESCE(SUM(amount),0) AS total FROM commissions GROUP BY status").all();
    const byDealType = db.prepare("SELECT deal_type, COUNT(*) AS c, COALESCE(SUM(amount),0) AS total FROM commissions GROUP BY deal_type").all();
    const byAgent = db.prepare(`
      SELECT COALESCE(u.name, 'Não atribuída') AS name, COALESCE(SUM(cm.amount),0) AS total
      FROM commissions cm LEFT JOIN users u ON cm.user_id = u.id GROUP BY cm.user_id ORDER BY total DESC`).all();
    const monthTarget = db.prepare(`SELECT value FROM settings WHERE key = 'monthly_target'`).get();
    const leasesIncome = db.prepare("SELECT COALESCE(SUM(monthly_rent),0) AS total FROM leases WHERE status = 'ativa'").get().total;
    res.json({ byStatus, byDealType, byAgent, monthlyTarget: monthTarget ? Number(monthTarget.value) : 0, activeLeaseIncome: leasesIncome });
  });

  return r;
}

export function searchRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ clients: [], properties: [], owners: [], tasks: [] });
    const like = `%${q}%`;

    const clients = db.prepare('SELECT id, name, email, phone, status, type, score FROM clients WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? OR company LIKE ? LIMIT 8').all(like, like, like, like);
    const properties = db.prepare('SELECT id, title, type, purpose, city, neighborhood, status, price_sale, price_rent FROM properties WHERE title LIKE ? OR address LIKE ? OR neighborhood LIKE ? OR city LIKE ? LIMIT 8').all(like, like, like, like);
    const owners = db.prepare('SELECT id, name, email, phone FROM owners WHERE name LIKE ? OR email LIKE ? OR cpf_cnpj LIKE ? LIMIT 5').all(like, like, like);
    const tasks = db.prepare('SELECT id, title, status, due_date, due_time FROM tasks WHERE title LIKE ? OR description LIKE ? LIMIT 5').all(like, like);

    res.json({ q, clients, properties, owners, tasks });
  });

  return r;
}
