# Portofolio Fullstack (HTML + CSS + JS + Node.js + SQLite)

## Struktur
- `index.html`, `style.css`, `script.js` : tampilan (terpisah)
- `server.js` : API REST + penyajian file
- `data/portofolio.db` : database SQLite (dibuat otomatis saat pertama jalan)

## Skema database
projects(id, title, category, year, description, tech, link, created_at)

## Menjalankan di komputer sendiri
1. Pasang Node.js versi 22.13 atau lebih baru (https://nodejs.org)
2. Di folder ini jalankan:
   - Windows (PowerShell): `$env:ADMIN_PASSWORD="passwordkamu"; node server.js`
   - Mac/Linux: `ADMIN_PASSWORD=passwordkamu node server.js`
3. Buka http://localhost:3000 lalu klik "Masuk admin"

Tidak perlu `npm install`. Kalau ADMIN_PASSWORD tidak diisi, password acak ditampilkan di terminal.

## Hosting (contoh: Render.com)
1. Unggah folder ini ke GitHub.
2. Render: New > Web Service > pilih repo. Build Command kosong, Start Command: `node server.js`.
3. Environment: `ADMIN_PASSWORD` = password kamu, `NODE_VERSION` = 22.
4. Agar data tidak hilang saat deploy ulang, tambahkan Persistent Disk (mis. mount di /data) dan set `DB_PATH=/data/portofolio.db`.
   Tanpa disk, database akan reset di hosting gratis.

## Endpoint
- GET /api/projects (publik)
- POST /api/projects, PUT /api/projects/:id, DELETE /api/projects/:id (admin, header `x-admin-key`)
