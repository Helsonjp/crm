import { Router } from 'express';
import { db, now, get, insert, update } from '../db.js';
import { jsonErr, pick, enrichTask, parsePagination, buildFilters } from './helpers.js';

const ALLOWED = ['title', 'description', 'due_date', 'due_time', 'priority', 'status', 'category', 'client_id', 'property_id', 'assigned_to'];

export function tasksRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      status: { col: 'status' },
      priority: { col: 'priority' },
      category: { col: 'category' },
      assigned_to: { col: 'assigned_to' },
      client_id: { col: 'client_id' },
      property_id: { col: 'property_id' },
    });
    const where = filters.clauses;
    const params = filters.params;

    if (req.query.q) {
      where.push('(title LIKE ? OR description LIKE ?)');
      params.push(`%${req.query.q}%`, `%${req.query.q}%`);
    }
    if (req.query.overdue) {
      where.push(`(due_date < date('now', 'localtime') AND status NOT IN ('concluida','cancelada'))`);
    }
    if (req.query.due_today) {
      where.push(`(due_date = date('now', 'localtime') AND status NOT IN ('concluida','cancelada'))`);
    }
    if (req.query.date_from) { where.push('due_date >= ?'); params.push(req.query.date_from); }
    if (req.query.date_to) { where.push('due_date <= ?'); params.push(req.query.date_to); }

    const total = db.prepare(`SELECT COUNT(*) AS c FROM tasks ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const rows = db.prepare(`SELECT * FROM tasks ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY
      CASE WHEN due_date IS NULL THEN 1 ELSE 0 END, due_date ASC, due_time ASC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ data: rows.map(enrichTask), total, page, limit });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ALLOWED);
    if (!data.title) return jsonErr(res, 400, 'Título é obrigatório');
    const t = now();
    const result = insert('tasks', { ...data, created_at: t });
    insert('activities', { kind: 'tarefa', description: `Tarefa criada: "${data.title}"`, client_id: data.client_id || null, property_id: data.property_id || null, user_id: data.assigned_to || null, created_at: t });
    res.status(201).json(enrichTask(get('tasks', result.id)));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const old = get('tasks', id);
    if (!old) return jsonErr(res, 404, 'Tarefa não encontrada');
    const data = pick(req.body, ALLOWED);
    if (data.status === 'concluida' && old.status !== 'concluida') {
      data.completed_at = now();
    }
    if (data.status && data.status !== 'concluida' && data.status !== old.status) {
      data.completed_at = null;
    }
    update('tasks', id, data);
    res.json(enrichTask(get('tasks', id)));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('tasks', id)) return jsonErr(res, 404, 'Tarefa não encontrada');
    const data = pick(req.body, ALLOWED);
    if (data.status === 'concluida') data.completed_at = now();
    if (data.status && data.status !== 'concluida') data.completed_at = null;
    update('tasks', id, data);
    res.json(enrichTask(get('tasks', id)));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

export function visitsRouter() {
  const r = Router();
  const ALLOWED_V = ['client_id', 'property_id', 'scheduled_at', 'duration_min', 'type', 'status', 'feedback', 'result', 'notes'];

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      status: { col: 'status' },
      type: { col: 'type' },
      client_id: { col: 'client_id' },
      property_id: { col: 'property_id' },
    });
    const where = filters.clauses;
    const params = filters.params;
    if (req.query.upcoming) { where.push('scheduled_at >= ?'); params.push(new Date().toISOString()); }
    if (req.query.past) { where.push('scheduled_at < ?'); params.push(new Date().toISOString()); }

    const total = db.prepare(`SELECT COUNT(*) AS c FROM visits ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';
    const rows = db.prepare(`SELECT * FROM visits ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY scheduled_at ${order} LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const enrich = (row) => {
      const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
      const prop = row.property_id ? db.prepare('SELECT title, neighborhood, city FROM properties WHERE id = ?').get(row.property_id) : null;
      return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null, property_neighborhood: prop ? prop.neighborhood : null, property_city: prop ? prop.city : null };
    };
    res.json({ data: rows.map(enrich), total, page, limit });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ALLOWED_V);
    if (!data.client_id || !data.property_id || !data.scheduled_at) return jsonErr(res, 400, 'Cliente, imóvel e data são obrigatórios');
    const t = now();
    const result = insert('visits', { ...data, created_at: t });
    const client = get('clients', data.client_id);
    insert('activities', { kind: 'visita', description: `Visita agendada para "${client ? client.name : ''}"`, client_id: data.client_id, property_id: data.property_id, user_id: null, created_at: t });
    res.status(201).json(get('visits', result.id));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('visits', id)) return jsonErr(res, 404, 'Visita não encontrada');
    const data = pick(req.body, ALLOWED_V);
    update('visits', id, data);
    if (data.status === 'realizada' || data.status === 'nao_compareceu') {
      const v = get('visits', id);
      const client = v.client_id ? get('clients', v.client_id) : null;
      insert('activities', { kind: 'visita', description: `Visita ${data.status === 'realizada' ? 'realizada' : 'sem comparecimento'} - ${client ? client.name : ''}`, client_id: v.client_id, property_id: v.property_id, user_id: null, created_at: now() });
    }
    res.json(get('visits', id));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('visits', id)) return jsonErr(res, 404, 'Visita não encontrada');
    const data = pick(req.body, ALLOWED_V);
    update('visits', id, data);
    res.json(get('visits', id));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM visits WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

export function proposalsRouter() {
  const r = Router();
  const ALLOWED_P = ['client_id', 'property_id', 'kind', 'amount', 'monthly_rent', 'term_months', 'status', 'counter_amount', 'valid_until', 'sent_at', 'notes'];

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      status: { col: 'status' },
      kind: { col: 'kind' },
      client_id: { col: 'client_id' },
      property_id: { col: 'property_id' },
    });
    const where = filters.clauses;
    const params = filters.params;
    const total = db.prepare(`SELECT COUNT(*) AS c FROM proposals ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const rows = db.prepare(`SELECT * FROM proposals ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const enrich = (row) => {
      const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
      const prop = row.property_id ? db.prepare('SELECT title FROM properties WHERE id = ?').get(row.property_id) : null;
      return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null };
    };
    res.json({ data: rows.map(enrich), total, page, limit });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ALLOWED_P);
    if (!data.client_id) return jsonErr(res, 400, 'Cliente é obrigatório');
    const t = now();
    const result = insert('proposals', { ...data, created_at: t, updated_at: t });
    const client = get('clients', data.client_id);
    insert('activities', { kind: 'proposta', description: `Proposta de ${fmtMoney(data.kind === 'locacao' ? (data.monthly_rent || 0) : data.amount || 0)} registrada para ${client ? client.name : ''}`, client_id: data.client_id, property_id: data.property_id || null, user_id: null, created_at: t });
    res.status(201).json(get('proposals', result.id));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const old = get('proposals', id);
    if (!old) return jsonErr(res, 404, 'Proposta não encontrada');
    const data = pick(req.body, ALLOWED_P);
    data.updated_at = now();
    if (data.status && data.status !== old.status && data.status === 'aceita') {
      insert('activities', { kind: 'proposta', description: 'Proposta aceita! Negócio fechado.', client_id: old.client_id, property_id: old.property_id, user_id: null, created_at: now() });
      if (old.property_id) {
        update('properties', old.property_id, { status: old.kind === 'locacao' ? 'alugado' : 'reservado', updated_at: now() });
      }
    }
    update('proposals', id, data);
    res.json(get('proposals', id));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const old = get('proposals', id);
    if (!old) return jsonErr(res, 404, 'Proposta não encontrada');
    const data = pick(req.body, ALLOWED_P);
    data.updated_at = now();
    update('proposals', id, data);
    res.json(get('proposals', id));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM proposals WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

function fmtMoney(v) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
