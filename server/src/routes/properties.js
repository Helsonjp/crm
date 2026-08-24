import { Router } from 'express';
import multer from 'multer';
import { extname, basename, join } from 'node:path';
import { existsSync, mkdirSync, unlinkSync, readFileSync } from 'node:fs';
import { db, now, get, insert, update, UPLOADS_DIR } from '../db.js';
import { jsonErr, pick, enrichProperty, buildFilters, fuzzyClause, parsePagination, likeParams } from './helpers.js';

const ALLOWED = ['type', 'purpose', 'title', 'description', 'address', 'neighborhood', 'city', 'state', 'zip', 'price_sale', 'price_rent', 'area', 'bedrooms', 'bathrooms', 'parking_spots', 'condo_fee', 'iptu', 'status', 'featured', 'images', 'amenities', 'owner_id', 'agent_id'];

const PROPERTY_PHOTO_DIR = join(UPLOADS_DIR, 'properties');
mkdirSync(PROPERTY_PHOTO_DIR, { recursive: true });

const IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/bmp']);
const MAX_PHOTOS = 20;

const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PROPERTY_PHOTO_DIR),
  filename: (req, file, cb) => {
    const ext = extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `prop-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});
const photoUpload = multer({ storage: photoStorage, limits: { fileSize: 12 * 1024 * 1024 } });

function isRealImage(filePath, mimetype) {
  let buf;
  try {
    buf = readFileSync(filePath);
  } catch {
    return false;
  }
  if (!buf || buf.length < 12) return false;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true; // JPEG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true; // PNG
  if (buf.slice(0, 4).toString('ascii') === 'GIF8') return true; // GIF
  if (buf.slice(0, 8).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return true; // WEBP
  if (buf[0] === 0x42 && buf[1] === 0x4d) return true; // BMP
  if (buf.slice(4, 12).toString('ascii') === 'ftypavif' || buf.slice(4, 12).toString('ascii') === 'ftypavis') return true; // AVIF
  return false;
}

function deletePhotoFile(url) {
  if (!url) return;
  const name = basename(url);
  const file = join(PROPERTY_PHOTO_DIR, name);
  try {
    if (existsSync(file)) unlinkSync(file);
  } catch { /* ignore */ }
}

function photoRows(propertyId) {
  return db.prepare('SELECT * FROM property_photos WHERE property_id = ? ORDER BY position ASC, id ASC').all(propertyId);
}

function ensureCover(propertyId) {
  const rows = photoRows(propertyId);
  if (!rows.length) return;
  if (!rows.some((p) => p.is_cover)) {
    db.prepare('UPDATE property_photos SET is_cover = 1 WHERE id = ?').run(rows[0].id);
  }
}

function deleteAllPhotoFiles(propertyId) {
  for (const p of photoRows(propertyId)) deletePhotoFile(p.url);
  db.prepare('DELETE FROM property_photos WHERE property_id = ?').run(propertyId);
}

export function propertiesRouter() {
  const r = Router();

  r.get('/', (req, res) => {
    const filters = buildFilters(req.query, {
      type: { col: 'type' },
      purpose: { col: 'purpose' },
      status: { col: 'status' },
      city: { col: 'city' },
      neighborhood: { col: 'neighborhood' },
      owner_id: { col: 'owner_id' },
      agent_id: { col: 'agent_id' },
      featured: { col: 'featured' },
    });
    const where = filters.clauses;
    const params = filters.params;

    if (req.query.q) {
      const cols = ['title', 'description', 'address', 'neighborhood', 'city', 'zip'];
      where.push(`(${fuzzyClause(cols, req.query.q)})`);
      cols.forEach(() => params.push(`%${req.query.q}%`));
    }
    if (req.query.min_price) { where.push('price_sale >= ?'); params.push(Number(req.query.min_price)); }
    if (req.query.max_price) { where.push('(price_sale <= ? OR price_sale IS NULL)'); params.push(Number(req.query.max_price)); }
    if (req.query.min_area) { where.push('area >= ?'); params.push(Number(req.query.min_area)); }
    if (req.query.bedrooms) { where.push('bedrooms >= ?'); params.push(Number(req.query.bedrooms)); }

    const total = db.prepare(`SELECT COUNT(*) AS c FROM properties ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...params).c;
    const { page, limit, offset } = parsePagination(req.query);
    const sortMap = {
      recent: 'created_at DESC',
      price_asc: 'price_sale ASC',
      price_desc: 'price_sale DESC',
      area: 'area DESC',
    };
    const sort = sortMap[req.query.sort] || sortMap.recent;
    const rows = db.prepare(`SELECT * FROM properties ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${sort} LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);
    res.json({ data: rows.map(enrichProperty), total, page, limit });
  });

  r.get('/:id', (req, res) => {
    const row = get('properties', Number(req.params.id));
    if (!row) return jsonErr(res, 404, 'Imóvel não encontrado');
    res.json(enrichProperty(row));
  });

  r.get('/:id/photos', (req, res) => {
    const row = get('properties', Number(req.params.id));
    if (!row) return jsonErr(res, 404, 'Imóvel não encontrado');
    res.json({ data: photoRows(row.id) });
  });

  r.post('/:id/photos/upload', photoUpload.single('file'), (req, res) => {
    const row = get('properties', Number(req.params.id));
    if (!row) return jsonErr(res, 404, 'Imóvel não encontrado');
    if (!req.file) return jsonErr(res, 400, 'Arquivo é obrigatório');
    const uploadedUrl = `/api/uploads/properties/${basename(req.file.path)}`;
    if (!IMAGE_MIME.has(req.file.mimetype) || !isRealImage(req.file.path, req.file.mimetype)) {
      deletePhotoFile(uploadedUrl);
      return jsonErr(res, 400, 'Formato de imagem não suportado (use JPG, PNG, WebP, GIF, AVIF ou BMP)');
    }
    const current = photoRows(row.id);
    if (current.length >= MAX_PHOTOS) {
      deletePhotoFile(uploadedUrl);
      return jsonErr(res, 400, `Máximo de ${MAX_PHOTOS} fotos por imóvel`);
    }
    const url = uploadedUrl;
    const isCover = current.length === 0 ? 1 : 0;
    const result = insert('property_photos', { property_id: row.id, url, is_cover: isCover, position: current.length, created_at: now() });
    res.status(201).json({ ...get('property_photos', result.id) });
  });

  r.put('/:id/photos/reorder', (req, res) => {
    const row = get('properties', Number(req.params.id));
    if (!row) return jsonErr(res, 404, 'Imóvel não encontrado');
    const order = Array.isArray(req.body?.photos) ? req.body.photos : [];
    if (order.length > MAX_PHOTOS) return jsonErr(res, 400, `Máximo de ${MAX_PHOTOS} fotos por imóvel`);
    const keepIds = new Set(order.map((item) => Number(item?.id)).filter(Boolean));
    const existing = photoRows(row.id);
    for (const ph of existing) {
      if (!keepIds.has(ph.id)) {
        deletePhotoFile(ph.url);
        db.prepare('DELETE FROM property_photos WHERE id = ?').run(ph.id);
      }
    }
    order.forEach((item, i) => {
      const id = Number(item?.id);
      if (!id) return;
      db.prepare('UPDATE property_photos SET position = ?, is_cover = 0 WHERE id = ? AND property_id = ?').run(i, id, row.id);
    });
    const coverId = Number(req.body?.cover_id) || null;
    if (coverId) {
      db.prepare('UPDATE property_photos SET is_cover = 1 WHERE id = ? AND property_id = ?').run(coverId, row.id);
    } else {
      const rows = photoRows(row.id);
      if (rows.length) db.prepare('UPDATE property_photos SET is_cover = 1 WHERE id = ?').run(rows[0].id);
    }
    db.prepare('UPDATE properties SET updated_at = ? WHERE id = ?').run(now(), row.id);
    res.json({ data: photoRows(row.id) });
  });

  r.delete('/:id/photos/:photoId', (req, res) => {
    const row = get('properties', Number(req.params.id));
    if (!row) return jsonErr(res, 404, 'Imóvel não encontrado');
    const photo = db.prepare('SELECT * FROM property_photos WHERE id = ? AND property_id = ?').get(Number(req.params.photoId), row.id);
    if (!photo) return jsonErr(res, 404, 'Foto não encontrada');
    deletePhotoFile(photo.url);
    db.prepare('DELETE FROM property_photos WHERE id = ?').run(photo.id);
    db.prepare('UPDATE property_photos SET position = position - 1 WHERE property_id = ? AND position > ?').run(row.id, photo.position);
    ensureCover(row.id);
    db.prepare('UPDATE properties SET updated_at = ? WHERE id = ?').run(now(), row.id);
    res.json({ ok: true });
  });

  r.post('/', (req, res) => {
    const data = pick(req.body, ALLOWED);
    if (!data.title || !data.city) return jsonErr(res, 400, 'Título e cidade são obrigatórios');
    const t = now();
    const images = Array.isArray(data.images) ? JSON.stringify(data.images) : '[]';
    const amenities = Array.isArray(data.amenities) ? JSON.stringify(data.amenities) : '[]';
    const result = insert('properties', { ...data, images, amenities, created_at: t, updated_at: t });
    res.status(201).json(enrichProperty(get('properties', result.id)));
  });

  r.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('properties', id)) return jsonErr(res, 404, 'Imóvel não encontrado');
    const data = pick(req.body, ALLOWED);
    if (Array.isArray(data.images)) data.images = JSON.stringify(data.images);
    if (Array.isArray(data.amenities)) data.amenities = JSON.stringify(data.amenities);
    data.updated_at = now();
    update('properties', id, data);
    res.json(enrichProperty(get('properties', id)));
  });

  r.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!get('properties', id)) return jsonErr(res, 404, 'Imóvel não encontrado');
    const data = pick(req.body, ALLOWED);
    if (Array.isArray(data.images)) data.images = JSON.stringify(data.images);
    if (Array.isArray(data.amenities)) data.amenities = JSON.stringify(data.amenities);
    data.updated_at = now();
    update('properties', id, data);
    res.json(enrichProperty(get('properties', id)));
  });

  r.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    deleteAllPhotoFiles(id);
    db.prepare('DELETE FROM activities WHERE property_id = ?').run(id);
    db.prepare('DELETE FROM properties WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  return r;
}
