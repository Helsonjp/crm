// Foto de demonstração para os imóveis.
// Baixa imagens realistas de banco de fotos licenciado (Unsplash) para
// server/uploads/properties e registra 10 fotos por imóvel em property_photos,
// com a primeira como capa. Idempotente: pula imóveis que já possuem fotos.
// Arquivos são nomeados pelo id da imagem, permitindo reuso e re-execução segura.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { db, now, UPLOADS_DIR } from './db.js';

const PHOTO_DIR = join(UPLOADS_DIR, 'properties');
mkdirSync(PHOTO_DIR, { recursive: true });

const PER_PROPERTY = 10;

// all: imagens usadas na galeria; cover: candidatas a capa (mais representativas do tipo).
const POOLS = {
  apartamento: {
    cover: ['1560448204-e02f11c3d0e2', '1522708323590-d24dbb6b0267', '1493809842364-78817add7ffb'],
    all: [
      '1560448204-e02f11c3d0e2', '1522708323590-d24dbb6b0267', '1493809842364-78817add7ffb',
      '1524758631624-e2822e304c36', '1554995207-c18c203602cb', '1583847268964-b28dc8f51f92',
      '1586023492125-27b2c045efd7', '1618773928121-c32242e63f39', '1600210492486-724fe5c67fb0',
      '1600607687920-4e2a09cf159d', '1600121848594-d8644e57abab', '1586105251261-72a756497a11',
      '1502672260266-1c1ef2d93688', '1523217582562-09d0def993a6', '1616486338812-3dadae4b4ace',
      '1522771739844-6a9f6d5f14af', '1505693416388-ac5ce068fe85', '1616594039964-ae9021a400a0',
      '1600566753190-17f0baa2a6c3', '1556911220-bff31c812dba', '1571508601891-ca5e7a713859',
      '1556909114-f6e7ad7d3136', '1584622650111-993a426fbf0a', '1552321554-5fefe8c9ef14',
      '1567496898669-ee935f5f647a', '1545324418-cc1a3fa10c00', '1523170335258-f5ed11844a49',
      '1536376072261-38c75010e6c9',
    ],
  },
  cobertura: {
    cover: ['1549399542-7e3f8b79c341', '1534438327276-14e5300c3a48'],
    all: [
      '1549399542-7e3f8b79c341', '1534438327276-14e5300c3a48', '1560448204-e02f11c3d0e2',
      '1554995207-c18c203602cb', '1522708323590-d24dbb6b0267', '1493809842364-78817add7ffb',
      '1522771739844-6a9f6d5f14af', '1600566753190-17f0baa2a6c3', '1584622650111-993a426fbf0a',
      '1512917774080-9991f1c4c750', '1545324418-cc1a3fa10c00', '1600607687939-ce8a6c25118c',
    ],
  },
  casa: {
    cover: ['1512917774080-9991f1c4c750', '1568605114967-8130f3a36994', '1600585154340-be6161a56a0c'],
    all: [
      '1512917774080-9991f1c4c750', '1568605114967-8130f3a36994', '1600585154340-be6161a56a0c',
      '1613490493576-7fde63acd811', '1449844908441-8829872d2607', '1580587771525-78b9dba3b914',
      '1600596542815-ffad4c1539a9', '1564013799919-ab600027ffc6', '1583608205776-bfd35f0d9f83',
      '1577495508048-b635879837f1', '1600607687939-ce8a6c25118c', '1493809842364-78817add7ffb',
      '1556911220-bff31c812dba',
    ],
  },
  sobrado: {
    cover: ['1580587771525-78b9dba3b914', '1564013799919-ab600027ffc6'],
    all: [
      '1580587771525-78b9dba3b914', '1564013799919-ab600027ffc6', '1600596542815-ffad4c1539a9',
      '1449844908441-8829872d2607', '1568605114967-8130f3a36994', '1522708323590-d24dbb6b0267',
      '1554995207-c18c203602cb', '1522771739844-6a9f6d5f14af', '1556911220-bff31c812dba',
      '1577495508048-b635879837f1', '1584622650111-993a426fbf0a', '1600607687939-ce8a6c25118c',
    ],
  },
  comercial: {
    cover: ['1497366216548-37526070297c', '1560518883-ce09059eeffa'],
    all: [
      '1497366216548-37526070297c', '1497366811353-6870744d04b2', '1560518883-ce09059eeffa',
      '1521737604893-d14cc237f11d', '1497215728101-856f4ea42174', '1600210492486-724fe5c67fb0',
      '1600607687920-4e2a09cf159d', '1600121848594-d8644e57abab', '1583847268964-b28dc8f51f92',
      '1503387762-592deb58ef4e', '1536376072261-38c75010e6c9', '1486406146926-c627a92ad1ab',
    ],
  },
  galpao: {
    cover: ['1586528116311-ad8dd3c8310d', '1553413077-190dd305871c'],
    all: [
      '1586528116311-ad8dd3c8310d', '1553413077-190dd305871c', '1565043666747-69f6646db940',
      '1534367610401-9f5ed68180aa', '1503387762-592deb58ef4e', '1536376072261-38c75010e6c9',
      '1486406146926-c627a92ad1ab', '1497366216548-37526070297c', '1497366811353-6870744d04b2',
      '1524758631624-e2822e304c36', '1600121848594-d8644e57abab',
    ],
  },
  terreno: {
    cover: ['1500382017468-9049fed747ef', '1500534314209-a25ddb2bd429', '1505142468610-359e7d316be0'],
    all: [
      '1500382017468-9049fed747ef', '1500534314209-a25ddb2bd429', '1500076656116-558758c991c1',
      '1505142468610-359e7d316be0', '1470252649378-9c29740c9fa8', '1466692476868-aef1dfb1e735',
      '1472214103451-9374bd1c798e', '1441974231531-c6227db76b6e', '1447752875215-b2761acb3c5d',
      '1470071459604-3b5ec3a7fe05', '1465146344425-f00d5f5c8f07', '1506703719100-a0f3a48c0f86',
      '1506905925346-21bda4d32df4', '1516069677018-378515003435',
    ],
  },
  studio: {
    cover: ['1583847268964-b28dc8f51f92', '1586023492125-27b2c045efd7'],
    all: [
      '1583847268964-b28dc8f51f92', '1586023492125-27b2c045efd7', '1618773928121-c32242e63f39',
      '1600210492486-724fe5c67fb0', '1600607687920-4e2a09cf159d', '1600121848594-d8644e57abab',
      '1505693416388-ac5ce068fe85', '1556909114-f6e7ad7d3136', '1524758631624-e2822e304c36',
      '1545324418-cc1a3fa10c00', '1567496898669-ee935f5f647a', '1523170335258-f5ed11844a49',
    ],
  },
  kitnet: {
    cover: ['1618773928121-c32242e63f39', '1600121848594-d8644e57abab'],
    all: [
      '1586023492125-27b2c045efd7', '1618773928121-c32242e63f39', '1600121848594-d8644e57abab',
      '1505693416388-ac5ce068fe85', '1556909114-f6e7ad7d3136', '1584622650111-993a426fbf0a',
      '1524758631624-e2822e304c36', '1554995207-c18c203602cb', '1567496898669-ee935f5f647a',
      '1523170335258-f5ed11844a49', '1600210492486-724fe5c67fb0',
    ],
  },
};

function detectPool(prop) {
  const t = (prop.title || '').toLowerCase();
  if (t.includes('cobertura')) return 'cobertura';
  if (t.includes('studio')) return 'studio';
  if (t.includes('kitnet')) return 'kitnet';
  if (t.includes('galp')) return 'galpao';
  if (t.includes('sobrado')) return 'sobrado';
  if (prop.type === 'terreno') return 'terreno';
  if (prop.type === 'comercial') return 'comercial';
  if (prop.type === 'casa') return 'casa';
  return 'apartamento';
}

async function downloadWithRetry(url, filePath, attempts = 3) {
  for (let i = 1; i <= attempts; i += 1) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      writeFileSync(filePath, buf);
      return;
    } catch (e) {
      if (i === attempts) throw e;
      await new Promise((r) => setTimeout(r, 800));
    }
  }
}

async function mapLimit(items, limit, fn) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx;
      idx += 1;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export async function seedPropertyPhotos({ force = false } = {}) {
  const props = db.prepare('SELECT id, title, type FROM properties ORDER BY id').all();
  const tasks = [];
  const urlOf = (imgId) => `/api/uploads/properties/photo-${imgId}.jpg`;
  const fileOf = (imgId) => join(PHOTO_DIR, `photo-${imgId}.jpg`);
  const coverCounter = {};

  for (const prop of props) {
    const existing = db.prepare('SELECT COUNT(*) AS c FROM property_photos WHERE property_id = ?').get(prop.id).c;
    if (!force && existing > 0) continue;
    if (force) db.prepare('DELETE FROM property_photos WHERE property_id = ?').run(prop.id);

    const poolKey = detectPool(prop);
    const pool = POOLS[poolKey] || POOLS.apartamento;
    const ci = coverCounter[poolKey] || 0;
    coverCounter[poolKey] = ci + 1;
    const coverId = pool.cover[ci % pool.cover.length];
    const gallery = pool.all.filter((id) => id !== coverId);
    const start = (prop.id * 5) % gallery.length;
    const ids = [coverId];
    for (let i = 0; i < PER_PROPERTY - 1; i += 1) {
      ids.push(gallery[(start + i) % gallery.length]);
    }
    const ts = now();

    ids.forEach((imgId, i) => {
      tasks.push({
        propId: prop.id,
        imgId,
        filePath: fileOf(imgId),
        url: urlOf(imgId),
        isCover: i === 0 ? 1 : 0,
        position: i,
        ts,
      });
    });
  }

  let downloaded = 0;
  let registered = 0;
  await mapLimit(tasks, 6, async (task) => {
    if (!existsSync(task.filePath)) {
      await downloadWithRetry(`https://images.unsplash.com/photo-${task.imgId}?w=1400&q=80&auto=format&fit=crop`, task.filePath);
      downloaded += 1;
    }
    db.prepare('INSERT INTO property_photos (property_id, url, is_cover, position, created_at) VALUES (?,?,?,?,?)')
      .run(task.propId, task.url, task.isCover, task.position, task.ts);
    registered += 1;
  });

  return { properties: props.length, photos_per_property: PER_PROPERTY, downloaded, registered };
}
