import { Router } from 'express';
import { db, now, get, insert, update, remove } from '../db.js';
import { jsonErr, pick } from './helpers.js';

export function crudRouter({ table, enrich, allowed, orderBy = 'id DESC', searchCols = [], autoTimestamps = false }) {
  const r = Router();

  r.get('/', (req, res) => {
    let rows;
    if (req.query.q && searchCols.length) {
      const like = searchCols.map((c) => `${c} LIKE ?`).join(' OR ');
      const params = searchCols.map(() => `%${req.query.q}%`);
      rows = db.prepare(`SELECT * FROM ${table} WHERE ${like} ORDER BY ${orderBy} LIMIT 200`).all(...params);
    } else {
      rows = db.prepare(`SELECT * FROM ${table} ORDER BY ${orderBy} LIMIT 200`).all();
    }
    res.json({ data: enrich ? rows.map(enrich) : rows });
  });

  r.get('/:id', (req, res) => {
    const row = get(table, Number(req.params.id));
    if (!row) return jsonErr(res, 404, 'Registro não encontrado');
    res.json(enrich ? enrich(row) : row);
  });

  r.post('/', (req, res) => {
    const data = allowed ? pick(req.body, allowed) : req.body;
    if (!Object.keys(data).length) return jsonErr(res, 400, 'Nenhum dado informado');
    if (autoTimestamps) {
      data.created_at = now();
      data.updated_at = now();
    }
    const result = insert(table, data);
    res.status(201).json(get(table, result.id));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const row = get(table, id);
    if (!row) return jsonErr(res, 404, 'Registro não encontrado');
    const data = allowed ? pick(req.body, allowed) : req.body;
    if (autoTimestamps) data.updated_at = now();
    if (Object.keys(data).length) {
      update(table, id, data);
    }
    res.json(get(table, id));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const row = get(table, id);
    if (!row) return jsonErr(res, 404, 'Registro não encontrado');
    const data = allowed ? pick(req.body, allowed) : req.body;
    if (autoTimestamps) data.updated_at = now();
    if (Object.keys(data).length) {
      update(table, id, data);
    }
    res.json(get(table, id));
  });

  r.delete('/:id', (req, res) => {
    remove(table, Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

export function usersRouter() {
  const r = Router();
  const allowed = ['name', 'email', 'phone', 'role', 'color', 'active', 'commission_rate'];

  r.get('/', (req, res) => {
    const rows = db.prepare(`SELECT u.*,
      (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id) AS client_count,
      (SELECT COUNT(*) FROM tasks t WHERE t.assigned_to = u.id AND t.status != 'concluida') AS open_tasks
      FROM users u ORDER BY u.name`).all();
    res.json({ data: rows });
  });
  r.post('/', (req, res) => {
    const data = pick(req.body, allowed);
    if (!data.name) return jsonErr(res, 400, 'Nome é obrigatório');
    const result = insert('users', { ...data, created_at: now() });
    res.status(201).json(get('users', result.id));
  });
  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('users', id)) return jsonErr(res, 404, 'Registro não encontrado');
    const data = pick(req.body, allowed);
    if (Object.keys(data).length) update('users', id, data);
    res.json(get('users', id));
  });
  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('users', id)) return jsonErr(res, 404, 'Registro não encontrado');
    const data = pick(req.body, allowed);
    if (Object.keys(data).length) update('users', id, data);
    res.json(get('users', id));
  });
  r.delete('/:id', (req, res) => {
    remove('users', Number(req.params.id));
    res.json({ ok: true });
  });
  return r;
}
