import { Router } from 'express';
import { db, todayIso } from '../db.js';

export function dashboardRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const count = (table, where = '') => db.prepare(`SELECT COUNT(*) AS c FROM ${table} ${where}`).get().c;

    const totalLeads = count('clients');
    const activeLeads = count('clients', "WHERE status NOT IN ('ganho','perdido')");
    const wonLeads = count('clients', "WHERE status = 'ganho'");
    const properties = count('properties', "WHERE status = 'disponivel'");
    const totalProperties = count('properties');
    const tasksOpen = count('tasks', "WHERE status NOT IN ('concluida','cancelada')");
    const tasksDueToday = count('tasks', "WHERE due_date = date('now','localtime') AND status NOT IN ('concluida','cancelada')");
    const tasksOverdue = count('tasks', "WHERE due_date < date('now','localtime') AND status NOT IN ('concluida','cancelada')");
    const visitsUpcoming = db.prepare('SELECT COUNT(*) AS c FROM visits WHERE scheduled_at >= ?').get(todayIso()).c;
    const leasesActive = count('leases', "WHERE status = 'ativa'");

    const commissionRows = db.prepare("SELECT * FROM commissions WHERE status = 'a_receber'").all();
    const commissionsToReceive = commissionRows.reduce((s, c) => s + (c.amount || 0), 0);
    const commissionPaid = db.prepare("SELECT SUM(amount) AS s FROM commissions WHERE status = 'recebida'").get().s || 0;
    const commissionPendingCount = commissionRows.length;

    const pipeline = db.prepare(`
      SELECT status, COUNT(*) AS c FROM clients
      WHERE status IN ('novo','contatado','qualificado','proposta','negociacao','ganho','perdido')
      GROUP BY status`).all();
    const pipelineMap = {};
    for (const p of pipeline) pipelineMap[p.status] = p.c;

    const funnel = ['novo', 'contatado', 'qualificado', 'proposta', 'negociacao', 'ganho'].map((s) => ({
      status: s,
      count: pipelineMap[s] || 0,
    }));

    const monthly = db.prepare(`
      SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS c
      FROM clients GROUP BY month ORDER BY month DESC LIMIT 6`).all().reverse();

    const revenueByMonth = db.prepare(`
      SELECT substr(created_at, 1, 7) AS month, SUM(amount) AS total
      FROM proposals WHERE status IN ('aceita','em_analise') GROUP BY month ORDER BY month DESC LIMIT 6`).all().reverse();

    const propertyByType = db.prepare(`SELECT type, COUNT(*) AS c FROM properties GROUP BY type ORDER BY c DESC`).all();
    const propertyByStatus = db.prepare(`SELECT status, COUNT(*) AS c FROM properties GROUP BY status`).all();
    const leadsBySource = db.prepare(`SELECT source, COUNT(*) AS c FROM clients WHERE source IS NOT NULL GROUP BY source ORDER BY c DESC`).all();

    const recentActivities = db.prepare('SELECT * FROM activities ORDER BY created_at DESC LIMIT 8').all().map((row) => {
      const user = row.user_id ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.user_id) : null;
      return { ...row, user_name: user ? user.name : null };
    });

    const upcomingVisits = db.prepare('SELECT * FROM visits WHERE scheduled_at >= ? ORDER BY scheduled_at ASC LIMIT 5').all(todayIso()).map((row) => {
      const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
      const prop = row.property_id ? db.prepare('SELECT title FROM properties WHERE id = ?').get(row.property_id) : null;
      return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null };
    });

    const upcomingTasks = db.prepare(`SELECT * FROM tasks WHERE due_date >= date('now','localtime') AND status NOT IN ('concluida','cancelada') ORDER BY due_date ASC, due_time ASC LIMIT 5`).all().map((row) => {
      const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
      return { ...row, client_name: client ? client.name : null };
    });

    const teamPerformance = db.prepare(`
      SELECT u.id, u.name, u.color,
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id) AS total_leads,
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id AND c.status = 'ganho') AS won_leads,
        (SELECT COUNT(*) FROM tasks t WHERE t.assigned_to = u.id AND t.status NOT IN ('concluida','cancelada')) AS open_tasks,
        (SELECT COALESCE(SUM(amount),0) FROM commissions cm WHERE cm.user_id = u.id AND cm.status IN ('a_receber','recebida')) AS commission_total
      FROM users u WHERE u.active = 1 ORDER BY won_leads DESC`).all();

    const recentLeads = db.prepare('SELECT * FROM clients ORDER BY created_at DESC LIMIT 6').all().map((row) => {
      const u = row.assigned_to ? db.prepare('SELECT name, color FROM users WHERE id = ?').get(row.assigned_to) : null;
      return { ...row, assigned_name: u ? u.name : null, assigned_color: u ? u.color : null };
    });

    res.json({
      kpis: {
        totalLeads, activeLeads, wonLeads,
        properties, totalProperties,
        tasksOpen, tasksDueToday, tasksOverdue,
        visitsUpcoming,
        leasesActive,
        commissionsToReceive, commissionPaid, commissionPendingCount,
        conversionRate: totalLeads ? Math.round((wonLeads / totalLeads) * 1000) / 10 : 0,
      },
      funnel,
      pipeline: pipelineMap,
      monthly,
      revenueByMonth,
      propertyByType,
      propertyByStatus,
      leadsBySource,
      recentActivities,
      upcomingVisits,
      upcomingTasks,
      teamPerformance,
      recentLeads,
    });
  });

  return r;
}
