import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
mkdirSync(DATA_DIR, { recursive: true });

export const UPLOADS_DIR = join(__dirname, '..', 'uploads');
mkdirSync(UPLOADS_DIR, { recursive: true });

const DB_PATH = join(DATA_DIR, 'crm.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'corretor',
  color TEXT NOT NULL DEFAULT '#6366f1',
  active INTEGER NOT NULL DEFAULT 1,
  commission_rate REAL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS owners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  whatsapp TEXT,
  cpf_cnpj TEXT,
  address TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  whatsapp TEXT,
  company TEXT,
  status TEXT NOT NULL DEFAULT 'novo',
  source TEXT,
  type TEXT NOT NULL DEFAULT 'comprador',
  score INTEGER NOT NULL DEFAULT 50,
  budget_min REAL,
  budget_max REAL,
  interest_type TEXT,
  region TEXT,
  notes TEXT,
  assigned_to INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_contact_at TEXT
);

CREATE TABLE IF NOT EXISTS properties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'venda',
  title TEXT NOT NULL,
  description TEXT,
  address TEXT,
  neighborhood TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'PB',
  zip TEXT,
  price_sale REAL,
  price_rent REAL,
  area REAL,
  bedrooms INTEGER DEFAULT 0,
  bathrooms INTEGER DEFAULT 0,
  parking_spots INTEGER DEFAULT 0,
  condo_fee REAL,
  iptu REAL,
  status TEXT NOT NULL DEFAULT 'disponivel',
  featured INTEGER NOT NULL DEFAULT 0,
  images TEXT DEFAULT '[]',
  amenities TEXT DEFAULT '[]',
  owner_id INTEGER REFERENCES owners(id),
  agent_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  due_date TEXT,
  due_time TEXT,
  priority TEXT NOT NULL DEFAULT 'media',
  status TEXT NOT NULL DEFAULT 'pendente',
  category TEXT NOT NULL DEFAULT 'outra',
  client_id INTEGER REFERENCES clients(id),
  property_id INTEGER REFERENCES properties(id),
  assigned_to INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  property_id INTEGER NOT NULL REFERENCES properties(id),
  scheduled_at TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 30,
  type TEXT NOT NULL DEFAULT 'presencial',
  status TEXT NOT NULL DEFAULT 'agendada',
  feedback TEXT,
  result TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS proposals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  property_id INTEGER REFERENCES properties(id),
  kind TEXT NOT NULL DEFAULT 'compra',
  amount REAL NOT NULL,
  monthly_rent REAL,
  term_months INTEGER,
  status TEXT NOT NULL DEFAULT 'rascunho',
  counter_amount REAL,
  valid_until TEXT,
  sent_at TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'outro',
  client_id INTEGER REFERENCES clients(id),
  property_id INTEGER REFERENCES properties(id),
  lease_id INTEGER REFERENCES leases(id),
  proposal_id INTEGER REFERENCES proposals(id),
  file_path TEXT,
  file_name TEXT,
  file_size INTEGER,
  mime_type TEXT,
  content TEXT,
  uploaded_by INTEGER REFERENCES users(id),
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS leases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL REFERENCES properties(id),
  client_id INTEGER NOT NULL REFERENCES clients(id),
  start_date TEXT NOT NULL,
  end_date TEXT,
  monthly_rent REAL NOT NULL,
  condo_included INTEGER NOT NULL DEFAULT 0,
  security_deposit REAL,
  payment_day INTEGER NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'ativa',
  auto_renew INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS commissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deal_type TEXT NOT NULL DEFAULT 'venda',
  client_id INTEGER REFERENCES clients(id),
  property_id INTEGER REFERENCES properties(id),
  user_id INTEGER REFERENCES users(id),
  amount REAL NOT NULL,
  rate REAL,
  status TEXT NOT NULL DEFAULT 'a_receber',
  scheduled_payment_date TEXT,
  paid_at TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'email',
  audience TEXT NOT NULL DEFAULT 'geral',
  subject TEXT,
  content TEXT,
  status TEXT NOT NULL DEFAULT 'rascunho',
  scheduled_at TEXT,
  sent_at TEXT,
  leads_contacted INTEGER NOT NULL DEFAULT 0,
  leads_converted INTEGER NOT NULL DEFAULT 0,
  budget REAL,
  cost REAL,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  user_id INTEGER REFERENCES users(id),
  channel TEXT NOT NULL DEFAULT 'email',
  direction TEXT NOT NULL DEFAULT 'outbound',
  subject TEXT,
  content TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  description TEXT NOT NULL,
  client_id INTEGER REFERENCES clients(id),
  property_id INTEGER REFERENCES properties(id),
  user_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  title TEXT NOT NULL,
  body TEXT,
  kind TEXT NOT NULL DEFAULT 'info',
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS states (
  uf TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  ibge_code TEXT
);

CREATE TABLE IF NOT EXISTS cities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  uf TEXT NOT NULL REFERENCES states(uf),
  ibge_code TEXT,
  UNIQUE(name, uf)
);

CREATE TABLE IF NOT EXISTS neighborhoods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  city_id INTEGER NOT NULL REFERENCES cities(id),
  UNIQUE(name, city_id)
);

CREATE TABLE IF NOT EXISTS property_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL REFERENCES properties(id),
  url TEXT NOT NULL,
  is_cover INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);
CREATE INDEX IF NOT EXISTS idx_clients_assigned ON clients(assigned_to);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_purpose ON properties(purpose);
CREATE INDEX IF NOT EXISTS idx_property_photos_property ON property_photos(property_id);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_visits_scheduled ON visits(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_messages_client ON messages(client_id);
CREATE INDEX IF NOT EXISTS idx_activities_client ON activities(client_id);
`;

export function initDb() {
  db.exec(SCHEMA);
  const cols = db.prepare('PRAGMA table_info(users)').all();
  if (!cols.some((c) => c.name === 'commission_rate')) {
    db.exec('ALTER TABLE users ADD COLUMN commission_rate REAL');
  }
}

export function now() {
  return new Date().toISOString();
}

export function todayIso() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function list(table, where = [], params = [], orderBy = 'id DESC') {
  const sql = `SELECT * FROM ${table}${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY ${orderBy}`;
  return db.prepare(sql).all(...params);
}

export function get(table, id) {
  return db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id) || null;
}

export function insert(table, data) {
  const keys = Object.keys(data);
  const cols = keys.join(', ');
  const placeholders = keys.map(() => '?').join(', ');
  const values = keys.map((k) => (data[k] === undefined ? null : data[k]));
  const res = db.prepare(`INSERT INTO ${table} (${cols}) VALUES (${placeholders})`).run(...values);
  return { id: Number(res.lastInsertRowid) };
}

export function update(table, id, data) {
  const keys = Object.keys(data);
  const sets = keys.map((k) => `${k} = ?`).join(', ');
  const values = keys.map((k) => (data[k] === undefined ? null : data[k]));
  db.prepare(`UPDATE ${table} SET ${sets} WHERE id = ?`).run(...values, id);
}

export function remove(table, id) {
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
}
