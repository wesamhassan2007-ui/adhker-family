// ينشئ جداول قاعدة البيانات تلقائياً عند أول طلب (نفس migrations/0001_init.sql).
export const SCHEMA=[
"CREATE TABLE IF NOT EXISTS members(\n  name TEXT PRIMARY KEY,\n  pw TEXT,\n  setup TEXT,\n  setup_exp INTEGER DEFAULT 0,\n  fails INTEGER DEFAULT 0,\n  locked_until INTEGER DEFAULT 0\n)",
"INSERT OR IGNORE INTO members(name) VALUES ('بابا'),('ماما'),('علي'),('يسرى'),('زهراء'),('بتول')",
"CREATE TABLE IF NOT EXISTS sessions(\n  id TEXT PRIMARY KEY,\n  name TEXT NOT NULL,\n  exp INTEGER NOT NULL,\n  created INTEGER NOT NULL,\n  ua TEXT\n)",
"CREATE INDEX IF NOT EXISTS sessions_name ON sessions(name)",
"CREATE TABLE IF NOT EXISTS ip_fails(ip TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL, v INTEGER NOT NULL, updated INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS media(name TEXT PRIMARY KEY, owner TEXT, data TEXT NOT NULL, updated INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS audit(t INTEGER NOT NULL, who TEXT, what TEXT NOT NULL)",
"CREATE TABLE IF NOT EXISTS vault_versions(id INTEGER PRIMARY KEY AUTOINCREMENT, size INTEGER NOT NULL, parts INTEGER NOT NULL, sha TEXT NOT NULL, by TEXT, created INTEGER NOT NULL, complete INTEGER NOT NULL DEFAULT 0, note TEXT)",
"CREATE TABLE IF NOT EXISTS vault_parts(vid INTEGER NOT NULL, i INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(vid,i))",
"CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)"
];
