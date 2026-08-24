import { Router } from 'express';
import multer from 'multer';
import { db, now, get, insert, update, UPLOADS_DIR } from '../db.js';
import { jsonErr, pick } from './helpers.js';
import { extname, basename, join } from 'node:path';
import { statSync } from 'node:fs';

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safe}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });

const ALLOWED = ['name', 'kind', 'client_id', 'property_id', 'lease_id', 'proposal_id', 'notes'];

export function documentsRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const { client_id, property_id, lease_id, kind } = req.query;
    const where = [];
    const params = [];
    if (client_id) { where.push('client_id = ?'); params.push(Number(client_id)); }
    if (property_id) { where.push('property_id = ?'); params.push(Number(property_id)); }
    if (lease_id) { where.push('lease_id = ?'); params.push(Number(lease_id)); }
    if (kind) { where.push('kind = ?'); params.push(kind); }
    const sql = `SELECT * FROM documents ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT 200`;
    const rows = db.prepare(sql).all(...params);
    const enriched = rows.map((row) => {
      const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
      const prop = row.property_id ? db.prepare('SELECT title FROM properties WHERE id = ?').get(row.property_id) : null;
      const user = row.uploaded_by ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.uploaded_by) : null;
      return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null, uploaded_name: user ? user.name : null };
    });
    res.json({ data: enriched });
  });

  r.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) return jsonErr(res, 400, 'Arquivo é obrigatório');
    const body = req.body || {};
    const name = body.name || req.file.originalname;
    const kind = body.kind || 'outro';
    const doc = {
      name,
      kind,
      client_id: body.client_id ? Number(body.client_id) : null,
      property_id: body.property_id ? Number(body.property_id) : null,
      lease_id: body.lease_id ? Number(body.lease_id) : null,
      proposal_id: body.proposal_id ? Number(body.proposal_id) : null,
      file_path: `/api/uploads/${basename(req.file.path)}`,
      file_name: req.file.originalname,
      file_size: req.file.size,
      mime_type: req.file.mimetype,
      uploaded_by: body.uploaded_by ? Number(body.uploaded_by) : null,
      notes: body.notes || null,
      created_at: now(),
    };
    const result = insert('documents', doc);
    res.status(201).json(get('documents', result.id));
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ALLOWED);
    if (!data.name) return jsonErr(res, 400, 'Nome é obrigatório');
    const result = insert('documents', { ...data, created_at: now() });
    res.status(201).json(get('documents', result.id));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('documents', id)) return jsonErr(res, 404, 'Documento não encontrado');
    const data = pick(req.body, ALLOWED);
    if (Object.keys(data).length) update('documents', id, data);
    res.json(get('documents', id));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('documents', id)) return jsonErr(res, 404, 'Documento não encontrado');
    const data = pick(req.body, ALLOWED);
    if (Object.keys(data).length) update('documents', id, data);
    res.json(get('documents', id));
  });

  r.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM documents WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return r;
}
