// Server portofolio: Node.js murni + SQLite bawaan (tanpa npm install). Butuh Node.js 22.13 ke atas.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'portofolio.db');
let ADMIN = process.env.ADMIN_PASSWORD;
if (!ADMIN) { ADMIN = crypto.randomBytes(9).toString('base64url'); console.log(`\n[!] ADMIN_PASSWORD belum diatur. Password sementara: ${ADMIN}\n`); }

/* ---------- Database ---------- */
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    category    TEXT    NOT NULL,
    year        INTEGER NOT NULL,
    description TEXT    NOT NULL,
    tech        TEXT    NOT NULL DEFAULT '',
    link        TEXT    NOT NULL DEFAULT '',
    created_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
if (db.prepare('SELECT COUNT(*) AS n FROM projects').get().n === 0) {
  const ins = db.prepare('INSERT INTO projects (title,category,year,description,tech) VALUES (?,?,?,?,?)');
  ins.run('Website Profil Sekolah', 'Web', 2025, 'Situs statis responsif untuk profil sekolah lengkap dengan galeri kegiatan.', 'HTML,CSS,JavaScript');
  ins.run('Aplikasi Catatan Harian', 'Web', 2026, 'Catatan sederhana dengan fitur tambah, ubah, hapus, dan pencarian.', 'JavaScript,SQLite');
  ins.run('Desain UI Toko Online', 'UI/UX', 2026, 'Prototipe antarmuka toko online untuk tugas mata kuliah desain interaksi.', 'Figma');
}
const toJson = r => ({ id: r.id, title: r.title, category: r.category, year: r.year, desc: r.description, tech: r.tech ? r.tech.split(',') : [], link: r.link });

/* ---------- Helper ---------- */
const send = (res, code, data) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(data === null ? '' : JSON.stringify(data)); };
function isAdmin(req) {
  const a = Buffer.from(String(req.headers['x-admin-key'] || '')), b = Buffer.from(ADMIN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function readBody(req) {
  return new Promise((ok, fail) => {
    let s = ''; req.on('data', c => { s += c; if (s.length > 20000) { fail(new Error('Data terlalu besar.')); req.destroy(); } });
    req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { fail(new Error('JSON tidak valid.')); } });
  });
}
function clean(b) {
  const t = v => String(v ?? '').trim();
  const p = { title: t(b.title).slice(0, 60), category: t(b.category).slice(0, 24), year: Number(b.year), description: t(b.desc).slice(0, 240), link: t(b.link).slice(0, 300),
    tech: (Array.isArray(b.tech) ? b.tech : []).map(x => t(x).replace(/,/g, '').slice(0, 24)).filter(Boolean).slice(0, 12).join(',') };
  if (!p.title || !p.category || !p.description) throw new Error('Judul, kategori, dan deskripsi wajib diisi.');
  if (!Number.isInteger(p.year) || p.year < 2000 || p.year > 2100) throw new Error('Tahun tidak valid.');
  if (p.link && !/^https?:\/\//i.test(p.link)) throw new Error('Link harus diawali http:// atau https://');
  return p;
}

/* ---------- Routing ---------- */
const PUBLIC = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/login' && req.method === 'POST') return isAdmin(req) ? send(res, 200, { ok: true }) : send(res, 401, { error: 'Password salah.' });

    const m = url.pathname.match(/^\/api\/projects(?:\/(\d+))?$/);
    if (m) {
      const id = m[1] && Number(m[1]);
      if (req.method === 'GET' && !id) return send(res, 200, db.prepare('SELECT * FROM projects ORDER BY year DESC, id DESC').all().map(toJson));
      if (!isAdmin(req)) return send(res, 401, { error: 'Khusus admin.' });
      if (req.method === 'POST' && !id) {
        const p = clean(await readBody(req));
        const r = db.prepare('INSERT INTO projects (title,category,year,description,tech,link) VALUES (?,?,?,?,?,?)').run(p.title, p.category, p.year, p.description, p.tech, p.link);
        return send(res, 201, { id: Number(r.lastInsertRowid) });
      }
      if (req.method === 'PUT' && id) {
        const p = clean(await readBody(req));
        const r = db.prepare('UPDATE projects SET title=?,category=?,year=?,description=?,tech=?,link=? WHERE id=?').run(p.title, p.category, p.year, p.description, p.tech, p.link, id);
        return r.changes ? send(res, 200, { ok: true }) : send(res, 404, { error: 'Projek tidak ditemukan.' });
      }
      if (req.method === 'DELETE' && id) {
        const r = db.prepare('DELETE FROM projects WHERE id=?').run(id);
        return r.changes ? send(res, 204, null) : send(res, 404, { error: 'Projek tidak ditemukan.' });
      }
      return send(res, 405, { error: 'Metode tidak didukung.' });
    }

    // File statis (hanya dari folder public)
    const file = path.join(PUBLIC, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!file.startsWith(PUBLIC + path.sep) || !MIME[path.extname(file)] || !fs.existsSync(file)) { res.writeHead(404); return res.end('Tidak ditemukan'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)], 'X-Content-Type-Options': 'nosniff' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { send(res, 400, { error: e.message }); }
}).listen(PORT, () => console.log(`Portofolio berjalan di http://localhost:${PORT}`));
