import express from 'express';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDb, db, UPLOADS_DIR } from './db.js';
import { seed } from './seed.js';
import { seedLocations } from './locations.js';
import { seedPropertyPhotos } from './property-photos.js';
import { clientsRouter } from './routes/clients.js';
import { propertiesRouter } from './routes/properties.js';
import { usersRouter, crudRouter } from './routes/crud.js';
import { tasksRouter, visitsRouter, proposalsRouter } from './routes/activities.js';
import { leasesRouter, commissionsRouter, campaignsRouter, messagesRouter, activitiesRouter, notificationsRouter, settingsRouter } from './routes/business.js';
import { documentsRouter } from './routes/documents.js';
import { dashboardRouter } from './routes/dashboard.js';
import { reportsRouter, searchRouter } from './routes/reports.js';
import { locationsRouter } from './routes/locations.js';
import { enrichOwner, enrichProperty, enrichDocument } from './routes/helpers.js';

initDb();
seedLocations();
seed();
seedPropertyPhotos().catch((e) => console.error('seedPropertyPhotos:', e.message));

const app = express();
app.use(express.json({ limit: '2mb' }));

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/api/health', (req, res) => {
  const tables = ['users', 'clients', 'properties', 'owners', 'tasks', 'visits', 'proposals', 'documents', 'leases', 'commissions', 'campaigns', 'messages'];
  const counts = {};
  for (const t of tables) {
    try {
      counts[t] = db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c;
    } catch (e) {
      counts[t] = -1;
    }
  }
  res.json({ ok: true, time: new Date().toISOString(), counts });
});

app.use('/api/uploads', express.static(UPLOADS_DIR));
app.use('/api/users', usersRouter());
app.use('/api/owners', crudRouter({ table: 'owners', enrich: enrichOwner, allowed: ['name', 'email', 'phone', 'whatsapp', 'cpf_cnpj', 'address', 'notes'], searchCols: ['name', 'email', 'cpf_cnpj'], autoTimestamps: true }));
app.use('/api/clients', clientsRouter());
app.use('/api/properties', propertiesRouter());
app.use('/api/tasks', tasksRouter());
app.use('/api/visits', visitsRouter());
app.use('/api/proposals', proposalsRouter());
app.use('/api/documents', documentsRouter());
app.use('/api/leases', leasesRouter());
app.use('/api/commissions', commissionsRouter());
app.use('/api/campaigns', campaignsRouter());
app.use('/api/messages', messagesRouter());
app.use('/api/activities', activitiesRouter());
app.use('/api/notifications', notificationsRouter());
app.use('/api/settings', settingsRouter());
app.use('/api/locations', locationsRouter());
app.use('/api/dashboard', dashboardRouter());
app.use('/api/reports', reportsRouter());
app.use('/api/search', searchRouter());

app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada' }));

const __dirname = dirname(fileURLToPath(import.meta.url));
const clientDist = join(__dirname, '..', '..', 'client', 'dist');

if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
}

app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path === '/api' || req.path.startsWith('/api/')) return next();
  const indexPath = join(clientDist, 'index.html');
  if (!existsSync(indexPath)) return next();
  res.sendFile(indexPath);
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor', detail: err.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`CRM API rodando na porta ${PORT}`);
});
