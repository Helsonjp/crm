import { Router } from 'express';
import { db } from '../db.js';

export function locationsRouter() {
  const r = Router();

  r.get('/states', (req, res) => {
    const rows = db.prepare('SELECT uf, name, ibge_code FROM states ORDER BY name').all();
    res.json({ data: rows });
  });

  r.get('/cities', (req, res) => {
    const uf = (req.query.uf || '').toString().toUpperCase();
    const rows = uf
      ? db.prepare('SELECT id, name, uf, ibge_code FROM cities WHERE uf = ? ORDER BY name').all(uf)
      : db.prepare('SELECT id, name, uf, ibge_code FROM cities ORDER BY uf, name').all();
    res.json({ data: rows });
  });

  r.get('/neighborhoods', (req, res) => {
    const cityId = parseInt(req.query.city_id, 10);
    if (Number.isNaN(cityId)) {
      const rows = db.prepare('SELECT n.id, n.name, n.city_id, c.name AS city, c.uf FROM neighborhoods n JOIN cities c ON c.id = n.city_id ORDER BY c.name, n.name').all();
      return res.json({ data: rows });
    }
    const rows = db.prepare('SELECT id, name, city_id FROM neighborhoods WHERE city_id = ? ORDER BY name').all(cityId);
    res.json({ data: rows });
  });

  return r;
}
