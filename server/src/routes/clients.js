import { Router } from 'express';
import { db, now, get, insert, update } from '../db.js';
import { jsonErr, pick, enrichClient, buildFilters, fuzzyClause, parsePagination } from './helpers.js';

const ALLOWED = ['name', 'email', 'phone', 'whatsapp', 'company', 'status', 'source', 'type', 'score', 'budget_min', 'budget_max', 'interest_type', 'region', 'notes', 'assigned_to', 'last_contact_at'];

export function clientsRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      status: { col: 'status' },
      source: { col: 'source' },
      type: { col: 'type' },
      assigned_to: { col: 'assigned_to' },
    });
    const where = filters.clauses;
    const params = filters.params;

    if (req.query.q) {
      const cols = ['name', 'email', 'phone', 'company', 'region', 'notes'];
      where.push(`(${fuzzyClause(cols, req.query.q)})`);
      cols.forEach(() => params.push(`%${req.query.q}%`));
    }

    if (req.query.min_score) {
      where.push('score >= ?');
      params.push(Number(req.query.min_score));
    }

    const total = db.prepare(`SELECT COUNT(*) AS c FROM clients ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const sort = req.query.sort === 'score' ? 'score DESC' : req.query.sort === 'created' ? 'created_at DESC' : req.query.sort === 'updated' ? 'updated_at DESC' : 'created_at DESC';
    const rows = db.prepare(`SELECT * FROM clients ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${sort} LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);
    res.json({ data: rows.map(enrichClient), total, page, limit });
  });

  r.get('/:id', (req, res) => {
    const row = get('clients', Number(req.params.id));
    if (!row) return jsonErr(res, 404, 'Lead não encontrado');
    res.json(enrichClient(row));
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ALLOWED);
    if (!data.name) return jsonErr(res, 400, 'Nome é obrigatório');
    const t = now();
    const result = insert('clients', { ...data, score: data.score ?? 50, status: data.status || 'novo', type: data.type || 'comprador', created_at: t, updated_at: t });
    const client = get('clients', result.id);
    insert('activities', { kind: 'criado', description: `Lead "${client.name}" criado`, client_id: client.id, property_id: null, user_id: data.assigned_to || null, created_at: t });
    res.status(201).json(enrichClient(client));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const old = get('clients', id);
    if (!old) return jsonErr(res, 404, 'Lead não encontrado');
    const data = pick(req.body, ALLOWED);
    let statusChanged = false;
    if (data.status && data.status !== old.status) {
      statusChanged = true;
      insert('activities', { kind: 'status', description: `Lead movido de "${old.status}" para "${data.status}"`, client_id: id, property_id: null, user_id: data.assigned_to || null, created_at: now() });
    }
    data.updated_at = now();
    update('clients', id, data);
    const client = get('clients', id);
    if (req.body.note && req.body.note.trim()) {
      insert('activities', { kind: 'comentario', description: req.body.note.trim(), client_id: id, property_id: null, user_id: data.assigned_to || null, created_at: now() });
    }
    res.json(enrichClient(client));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const old = get('clients', id);
    if (!old) return jsonErr(res, 404, 'Lead não encontrado');
    const data = pick(req.body, ALLOWED);
    if (data.status && data.status !== old.status) {
      insert('activities', { kind: 'status', description: `Lead movido de "${old.status}" para "${data.status}"`, client_id: id, property_id: null, user_id: data.assigned_to || null, created_at: now() });
    }
    data.updated_at = now();
    update('clients', id, data);
    res.json(enrichClient(get('clients', id)));
  });

  r.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM activities WHERE client_id = ?').run(id);
    db.prepare('DELETE FROM clients WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  r.get('/:id/related', (req, res) => {
    const id = Number(req.params.id);
    const client = get('clients', id);
    if (!client) return jsonErr(res, 404, 'Lead não encontrado');
    const activities = db.prepare('SELECT * FROM activities WHERE client_id = ? ORDER BY created_at DESC LIMIT 60').all(id);
    const tasks = db.prepare('SELECT * FROM tasks WHERE client_id = ? ORDER BY due_date ASC').all(id);
    const visits = db.prepare('SELECT * FROM visits WHERE client_id = ? ORDER BY scheduled_at DESC').all(id);
    const proposals = db.prepare('SELECT * FROM proposals WHERE client_id = ? ORDER BY created_at DESC').all(id);
    const messages = db.prepare('SELECT * FROM messages WHERE client_id = ? ORDER BY sent_at DESC').all(id);
    const documents = db.prepare('SELECT * FROM documents WHERE client_id = ? ORDER BY created_at DESC').all(id);
    res.json({
      activities,
      tasks: tasks.map((t) => {
        const u = t.assigned_to ? db.prepare('SELECT name FROM users WHERE id = ?').get(t.assigned_to) : null;
        return { ...t, assigned_name: u ? u.name : null };
      }),
      visits,
      proposals,
      messages,
      documents,
    });
  });

  return r;
}
