import { db } from '../db.js';

export function jsonErr(res, status, message) {
  return res.status(status).json({ error: message });
}

export function pick(data, allowed) {
  const out = {};
  for (const key of allowed) {
    if (data[key] !== undefined) out[key] = data[key];
  }
  return out;
}

export function enrichClient(row) {
  if (!row) return row;
  const u = row.assigned_to ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.assigned_to) : null;
  return { ...row, assigned_name: u ? u.name : null };
}

export function enrichProperty(row) {
  if (!row) return row;
  const owner = row.owner_id ? db.prepare('SELECT name FROM owners WHERE id = ?').get(row.owner_id) : null;
  const agent = row.agent_id ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.agent_id) : null;
  const legacyImages = row.images ? safeJson(row.images, []) : [];
  const photos = db.prepare('SELECT * FROM property_photos WHERE property_id = ? ORDER BY position ASC, id ASC').all(row.id);
  const images = photos.length ? photos.map((p) => p.url) : legacyImages;
  const cover = photos.find((p) => p.is_cover);
  const amenities = row.amenities ? safeJson(row.amenities, []) : [];
  return {
    ...row,
    owner_name: owner ? owner.name : null,
    agent_name: agent ? agent.name : null,
    images,
    photos,
    amenities,
    image: cover ? cover.url : (images.length ? images[0] : null),
  };
}

export function enrichOwner(row) {
  if (!row) return row;
  const count = db.prepare('SELECT COUNT(*) AS c FROM properties WHERE owner_id = ?').get(row.id).c;
  return { ...row, property_count: count };
}

export function enrichTask(row) {
  if (!row) return row;
  const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
  const user = row.assigned_to ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.assigned_to) : null;
  const prop = row.property_id ? db.prepare('SELECT title FROM properties WHERE id = ?').get(row.property_id) : null;
  return { ...row, client_name: client ? client.name : null, assigned_name: user ? user.name : null, property_title: prop ? prop.title : null };
}

export function enrichVisit(row) {
  if (!row) return row;
  const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
  const prop = row.property_id ? db.prepare('SELECT title, city, neighborhood, price_rent, price_sale FROM properties WHERE id = ?').get(row.property_id) : null;
  return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null, property_city: prop ? prop.city : null };
}

export function enrichProposal(row) {
  if (!row) return row;
  const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
  const prop = row.property_id ? db.prepare('SELECT title FROM properties WHERE id = ?').get(row.property_id) : null;
  return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null };
}

export function enrichLease(row) {
  if (!row) return row;
  const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
  const prop = row.property_id ? db.prepare('SELECT title, neighborhood, city FROM properties WHERE id = ?').get(row.property_id) : null;
  return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null, property_neighborhood: prop ? prop.neighborhood : null, property_city: prop ? prop.city : null };
}

export function enrichCommission(row) {
  if (!row) return row;
  const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
  const prop = row.property_id ? db.prepare('SELECT title FROM properties WHERE id = ?').get(row.property_id) : null;
  const user = row.user_id ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.user_id) : null;
  return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null, user_name: user ? user.name : null };
}

export function enrichDocument(row) {
  if (!row) return row;
  const client = row.client_id ? db.prepare('SELECT name FROM clients WHERE id = ?').get(row.client_id) : null;
  const prop = row.property_id ? db.prepare('SELECT title FROM properties WHERE id = ?').get(row.property_id) : null;
  const user = row.uploaded_by ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.uploaded_by) : null;
  return { ...row, client_name: client ? client.name : null, property_title: prop ? prop.title : null, uploaded_name: user ? user.name : null };
}

export function enrichCampaign(row) {
  if (!row) return row;
  return row;
}

export function enrichMessage(row) {
  if (!row) return row;
  const client = row.client_id ? db.prepare('SELECT name, phone FROM clients WHERE id = ?').get(row.client_id) : null;
  const user = row.user_id ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.user_id) : null;
  return { ...row, client_name: client ? client.name : null, client_phone: client ? client.phone : null, user_name: user ? user.name : null };
}

function safeJson(str, fallback) {
  try {
    const v = JSON.parse(str);
    return Array.isArray(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

export function clampInt(v, min, max, def) {
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return def;
  return Math.max(min, Math.min(max, n));
}

export function parsePagination(query) {
  const page = clampInt(query.page, 1, 100000, 1);
  const limit = clampInt(query.limit, 1, 500, 50);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function buildFilters(query, map) {
  const clauses = [];
  const params = [];
  for (const [key, { col, cast }] of Object.entries(map)) {
    const val = query[key];
    if (val !== undefined && val !== '') {
      clauses.push(`${col} = ?`);
      params.push(cast ? cast(val) : val);
    }
  }
  return { clauses, params };
}

export function fuzzyClause(columns, term) {
  return columns.map((c) => `${c} LIKE ?`).join(' OR ');
}

export function likeParams(term) {
  return [`%${term}%`];
}
