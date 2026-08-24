import { Router } from 'express';
import { db, now, get, insert, update } from '../db.js';
import { jsonErr, pick, parsePagination, buildFilters, enrichLease } from './helpers.js';

const ALLOWED = ['property_id', 'client_id', 'start_date', 'end_date', 'monthly_rent', 'condo_included', 'security_deposit', 'payment_day', 'status', 'auto_renew', 'notes'];

export function leasesRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      status: { col: 'status' },
      property_id: { col: 'property_id' },
      client_id: { col: 'client_id' },
    });
    const where = filters.clauses;
    const params = filters.params;
    if (req.query.active) { where.push("status = 'ativa'"); }
    const total = db.prepare(`SELECT COUNT(*) AS c FROM leases ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const rows = db.prepare(`SELECT * FROM leases ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY start_date DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ data: rows.map(enrichLease), total, page, limit });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ALLOWED);
    if (!data.property_id || !data.client_id) return jsonErr(res, 400, 'Imóvel e locatário são obrigatórios');
    const t = now();
    const result = insert('leases', { ...data, created_at: t, updated_at: t });
    const lease = get('leases', result.id);
    update('properties', data.property_id, { status: 'alugado', updated_at: t });
    const client = get('clients', data.client_id);
    insert('activities', { kind: 'documento', description: `Contrato de locação iniciado para ${client ? client.name : ''}`, client_id: data.client_id, property_id: data.property_id, user_id: null, created_at: t });
    res.status(201).json(enrichLease(lease));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const old = get('leases', id);
    if (!old) return jsonErr(res, 404, 'Locação não encontrada');
    const data = pick(req.body, ALLOWED);
    data.updated_at = now();
    update('leases', id, data);
    const lease = get('leases', id);
    if (data.status === 'encerrada' || data.status === 'cancelada') {
      update('properties', old.property_id, { status: 'disponivel', updated_at: now() });
    } else if (data.status === 'ativa' && old.status !== 'ativa') {
      update('properties', old.property_id, { status: 'alugado', updated_at: now() });
    }
    res.json(enrichLease(lease));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('leases', id)) return jsonErr(res, 404, 'Locação não encontrada');
    const data = pick(req.body, ALLOWED);
    data.updated_at = now();
    update('leases', id, data);
    res.json(enrichLease(get('leases', id)));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM leases WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

const COMM_ALLOWED = ['deal_type', 'client_id', 'property_id', 'user_id', 'amount', 'rate', 'status', 'scheduled_payment_date', 'paid_at', 'notes'];

export function commissionsRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      status: { col: 'status' },
      deal_type: { col: 'deal_type' },
      user_id: { col: 'user_id' },
    });
    const where = filters.clauses;
    const params = filters.params;
    const total = db.prepare(`SELECT COUNT(*) AS c FROM commissions ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const rows = db.prepare(`SELECT * FROM commissions ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const enrich = (row) => {
      const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
      const prop = row.property_id ? db.prepare('SELECT title FROM properties WHERE id = ?').get(row.property_id) : null;
      const user = row.user_id ? db.prepare('SELECT name, color FROM users WHERE id = ?').get(row.user_id) : null;
      return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null, user_name: user ? user.name : null, user_color: user ? user.color : null };
    };
    res.json({ data: rows.map(enrich), total, page, limit });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, COMM_ALLOWED);
    if (!data.amount) return jsonErr(res, 400, 'Valor é obrigatório');
    const t = now();
    const result = insert('commissions', { ...data, created_at: t });
    res.status(201).json(get('commissions', result.id));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('commissions', id)) return jsonErr(res, 404, 'Comissão não encontrada');
    const data = pick(req.body, COMM_ALLOWED);
    if (data.status === 'recebida' && !data.paid_at) data.paid_at = now();
    update('commissions', id, data);
    res.json(get('commissions', id));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('commissions', id)) return jsonErr(res, 404, 'Comissão não encontrada');
    const data = pick(req.body, COMM_ALLOWED);
    update('commissions', id, data);
    res.json(get('commissions', id));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM commissions WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

const CAMP_ALLOWED = ['name', 'channel', 'audience', 'subject', 'content', 'status', 'scheduled_at', 'sent_at', 'leads_contacted', 'leads_converted', 'budget', 'cost', 'notes'];

export function campaignsRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      status: { col: 'status' },
      channel: { col: 'channel' },
    });
    const where = filters.clauses;
    const params = filters.params;
    const total = db.prepare(`SELECT COUNT(*) AS c FROM campaigns ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const rows = db.prepare(`SELECT * FROM campaigns ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ data: rows, total, page, limit });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, CAMP_ALLOWED);
    if (!data.name) return jsonErr(res, 400, 'Nome é obrigatório');
    const t = now();
    const result = insert('campaigns', { ...data, created_at: t });
    res.status(201).json(get('campaigns', result.id));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('campaigns', id)) return jsonErr(res, 404, 'Campanha não encontrada');
    const data = pick(req.body, CAMP_ALLOWED);
    if (data.status === 'enviada' && !data.sent_at) {
      data.sent_at = now();
      data.scheduled_at = null;
      const audienceCount = db.prepare(`SELECT COUNT(*) AS c FROM clients ${data.audience && data.audience !== 'geral' ? 'WHERE type = ?' : ''}`)
        .get(...(data.audience && data.audience !== 'geral' ? [mapAudience(data.audience)] : [])).c;
      data.leads_contacted = data.leads_contacted || audienceCount;
    }
    update('campaigns', id, data);
    res.json(get('campaigns', id));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('campaigns', id)) return jsonErr(res, 404, 'Campanha não encontrada');
    const data = pick(req.body, CAMP_ALLOWED);
    update('campaigns', id, data);
    res.json(get('campaigns', id));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM campaigns WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

function mapAudience(aud) {
  const map = { compradores: 'comprador', vendedores: 'vendedor', locacao: 'locatario', investidores: 'investidor' };
  return map[aud] || 'comprador';
}

const MSG_ALLOWED = ['client_id', 'user_id', 'channel', 'direction', 'subject', 'content', 'sent_at'];

export function messagesRouter() {
  const r = Router();

  r.get('/conversations', (req, res) => {
    const rows = db.prepare(`
      SELECT m.client_id,
             (SELECT name FROM clients WHERE id = m.client_id) AS person,
             (SELECT phone FROM clients WHERE id = m.client_id) AS phone,
             (SELECT content FROM messages WHERE client_id = m.client_id ORDER BY sent_at DESC LIMIT 1) AS last_message,
             MAX(m.sent_at) AS last_at,
             SUM(CASE WHEN m.direction = 'inbound' THEN 1 ELSE 0 END) AS unread
      FROM messages m
      WHERE m.client_id IS NOT NULL
      GROUP BY m.client_id
      ORDER BY last_at DESC`).all();

    const enriched = rows.map((row) => ({
      id: row.client_id,
      person: row.person || `Cliente #${row.client_id}`,
      phone: row.phone,
      last_message: row.last_message,
      last_at: row.last_at,
      unread: row.unread || 0,
      messages: db.prepare('SELECT * FROM messages WHERE client_id = ? ORDER BY sent_at ASC').all(row.client_id).map((m) => {
        const user = m.user_id ? db.prepare('SELECT name, color FROM users WHERE id = ?').get(m.user_id) : null;
        return { ...m, user_name: user ? user.name : null, user_color: user ? user.color : null };
      }),
    }));
    res.json({ conversations: enriched });
  });

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      channel: { col: 'channel' },
      direction: { col: 'direction' },
      client_id: { col: 'client_id' },
    });
    const where = filters.clauses;
    const params = filters.params;
    if (req.query.q) {
      where.push('(content LIKE ? OR subject LIKE ?)');
      params.push(`%${req.query.q}%`, `%${req.query.q}%`);
    }
    const total = db.prepare(`SELECT COUNT(*) AS c FROM messages ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const rows = db.prepare(`SELECT * FROM messages ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY sent_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const enrich = (row) => {
      const client = row.client_id ? db.prepare('SELECT name, phone FROM clients WHERE id = ?').get(row.client_id) : null;
      const user = row.user_id ? db.prepare('SELECT name, color FROM users WHERE id = ?').get(row.user_id) : null;
      return { ...row, client_name: client ? client.name : null, client_phone: client ? client.phone : null, user_name: user ? user.name : null, user_color: user ? user.color : null };
    };
    res.json({ data: rows.map(enrich), total, page, limit });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, MSG_ALLOWED);
    if (!data.client_id || !data.content) return jsonErr(res, 400, 'Cliente e conteúdo são obrigatórios');
    const t = data.sent_at || now();
    const result = insert('messages', { ...data, sent_at: t, created_at: t });
    const client = get('clients', data.client_id);
    if (client && data.direction === 'outbound') {
      update('clients', client.id, { last_contact_at: t, updated_at: t });
    }
    insert('activities', { kind: 'mensagem', description: `${data.direction === 'outbound' ? 'Mensagem enviada' : 'Mensagem recebida'} via ${data.channel} - ${client ? client.name : ''}`, client_id: data.client_id, property_id: null, user_id: data.user_id || null, created_at: t });
    res.status(201).json(get('messages', result.id));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM messages WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

export function activitiesRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
    const clientFilter = req.query.client_id ? 'WHERE client_id = ?' : '';
    const params = req.query.client_id ? [Number(req.query.client_id)] : [];
    const rows = db.prepare(`SELECT * FROM activities ${clientFilter} ORDER BY created_at DESC LIMIT ?`).all(...params, limit);
    const enriched = rows.map((row) => {
      const user = row.user_id ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.user_id) : null;
      const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
      return { ...row, user_name: user ? user.name : null, client_name: client ? client.name : null };
    });
    res.json({ data: enriched });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ['kind', 'description', 'client_id', 'property_id', 'user_id']);
    if (!data.description) return jsonErr(res, 400, 'Descrição é obrigatória');
    const result = insert('activities', { ...data, created_at: now() });
    res.status(201).json(get('activities', result.id));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM activities WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

export function notificationsRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50').all();
    const unread = db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE read = 0').get().c;
    res.json({ data: rows, unread });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ['user_id', 'title', 'body', 'kind']);
    if (!data.title) return jsonErr(res, 400, 'Título é obrigatório');
    const result = insert('notifications', { ...data, read: 0, created_at: now() });
    res.status(201).json(get('notifications', result.id));
  });

  r.patch('/:id/read', (req, res) => {
    update('notifications', Number(req.params.id), { read: 1 });
    res.json({ ok: true });
  });

  r.patch('/read-all', (req, res) => {
    db.prepare('UPDATE notifications SET read = 1 WHERE read = 0').run();
    res.json({ ok: true });
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM notifications WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}

export function settingsRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM settings').all();
    const out = {};
    for (const row of rows) out[row.key] = row.value;
    res.json(out);
  });

  r.put('/', (req, res) => {
    const body = req.body || {};
    for (const [k, v] of Object.entries(body)) {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(k, String(v));
    }
    const rows = db.prepare('SELECT * FROM settings').all();
    const out = {};
    for (const row of rows) out[row.key] = row.value;
    res.json(out);
  });

  return r;
}
