-- الحسابات: كلمة السر محفوظة كبصمة (PBKDF2) وليست نصاً
CREATE TABLE IF NOT EXISTS members(
  name TEXT PRIMARY KEY,
  pw TEXT,
  setup TEXT,
  setup_exp INTEGER DEFAULT 0,
  fails INTEGER DEFAULT 0,
  locked_until INTEGER DEFAULT 0
);
INSERT OR IGNORE INTO members(name) VALUES ('بابا'),('ماما'),('علي'),('يسرى'),('زهراء'),('بتول');
-- الجلسات: نحفظ بصمة الرمز فقط
CREATE TABLE IF NOT EXISTS sessions(
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  exp INTEGER NOT NULL,
  created INTEGER NOT NULL,
  ua TEXT
);
CREATE INDEX IF NOT EXISTS sessions_name ON sessions(name);
CREATE TABLE IF NOT EXISTS ip_fails(ip TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
-- بيانات الأذكار (نفس شكل وثيقة Firebase القديمة)
CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL, v INTEGER NOT NULL, updated INTEGER NOT NULL);
-- الصور (صور الأفراد، صورة العائلة، الشهادات)
CREATE TABLE IF NOT EXISTS media(name TEXT PRIMARY KEY, owner TEXT, data TEXT NOT NULL, updated INTEGER NOT NULL);
-- سجل العمليات الحساسة
CREATE TABLE IF NOT EXISTS audit(t INTEGER NOT NULL, who TEXT, what TEXT NOT NULL);
-- خزانة الوثائق: نحفظ فقط ملفاً مشفّراً من جهاز بابا/ماما. الخادم لا يملك مفتاح الفك.
CREATE TABLE IF NOT EXISTS vault_versions(id INTEGER PRIMARY KEY AUTOINCREMENT, size INTEGER NOT NULL, parts INTEGER NOT NULL, sha TEXT NOT NULL, by TEXT, created INTEGER NOT NULL, complete INTEGER NOT NULL DEFAULT 0, note TEXT);
CREATE TABLE IF NOT EXISTS vault_parts(vid INTEGER NOT NULL, i INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(vid,i));
