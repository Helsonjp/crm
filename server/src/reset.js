// Reset e re-seed do banco de demonstração.
// Limpa todas as tabelas de dados e re-cria os dados de demonstração
// regionalizados para a Paraíba (João Pessoa, Cabedelo e Santa Rita).
import { db, initDb } from './db.js';
import { seedLocations } from './locations.js';
import { seed } from './seed.js';
import { seedPropertyPhotos } from './property-photos.js';

const TABLES = [
  'property_photos',
  'notifications',
  'activities',
  'messages',
  'campaigns',
  'commissions',
  'leases',
  'documents',
  'proposals',
  'visits',
  'tasks',
  'clients',
  'properties',
  'owners',
  'users',
  'neighborhoods',
  'cities',
  'states',
  'settings',
];

initDb();

for (const t of TABLES) {
  db.prepare(`DELETE FROM ${t}`).run();
}

seedLocations();
const result = seed();
const photos = await seedPropertyPhotos({ force: true });

console.log(JSON.stringify({ reset: true, ...result, photos }, null, 2));
