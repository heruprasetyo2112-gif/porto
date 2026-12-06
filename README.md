# Portofolioku

Website portofolio personal untuk menampilkan project, teknologi yang digunakan, dan tautan ke hasil karya. Pengunjung dapat mencari project dan memfilter berdasarkan kategori, sementara admin dapat mengelola daftar project melalui antarmuka web.

## Fitur

- Tampilan responsif dengan pilihan tema terang dan gelap.
- Daftar project dengan pencarian dan filter kategori.
- Ringkasan jumlah project, teknologi, dan tahun terbaru.
- Login admin untuk menambah, mengubah, dan menghapus project.
- Penyimpanan data menggunakan SQLite.
- API REST sederhana untuk membaca dan mengelola project.

## Teknologi

- HTML, CSS, dan JavaScript
- Node.js `22.13.0` atau lebih baru
- SQLite bawaan Node.js (`node:sqlite`)

Tidak ada dependensi npm eksternal, sehingga `npm install` tidak diperlukan.

## Menjalankan secara lokal

1. Pastikan Node.js versi `22.13.0` atau lebih baru sudah terpasang:

   ```bash
   node --version
   ```

2. Buka terminal di folder proyek, lalu atur password admin dan jalankan server.

   **Windows PowerShell:**

   ```powershell
   $env:ADMIN_PASSWORD="password-yang-kuat"
   node server.js
   ```

   **Git Bash, macOS, atau Linux:**

   ```bash
   ADMIN_PASSWORD="password-yang-kuat" node server.js
   ```

   Alternatifnya, jalankan `npm start` setelah mengatur `ADMIN_PASSWORD` di terminal.

3. Buka [http://localhost:3000](http://localhost:3000) di browser, lalu pilih **Masuk admin** untuk mengelola project.

Jika `ADMIN_PASSWORD` tidak diatur, server akan membuat password sementara dan menampilkannya di terminal saat mulai. Gunakan password itu untuk login admin.

Tekan `Ctrl+C` di terminal untuk menghentikan server.

## Data dan konfigurasi

Database SQLite dibuat otomatis di `data/portofolio.db`. Jika database masih kosong, aplikasi akan mengisinya dengan beberapa project contoh.

| Variabel | Kegunaan | Nilai bawaan |
| --- | --- | --- |
| `PORT` | Port server | `3000` |
| `ADMIN_PASSWORD` | Password untuk login admin | Dibuat acak saat server dimulai |
| `DB_PATH` | Lokasi file database SQLite | `data/portofolio.db` |

## API

Semua endpoint mengembalikan JSON, kecuali `DELETE` yang berhasil mengembalikan status `204`.

| Metode | Endpoint | Akses | Kegunaan |
| --- | --- | --- | --- |
| `POST` | `/api/login` | Publik | Memeriksa password admin melalui header `x-admin-key` |
| `GET` | `/api/projects` | Publik | Mendapatkan semua project |
| `POST` | `/api/projects` | Admin | Menambahkan project |
| `PUT` | `/api/projects/:id` | Admin | Memperbarui project |
| `DELETE` | `/api/projects/:id` | Admin | Menghapus project |

Permintaan yang memerlukan akses admin harus menyertakan header:

```http
x-admin-key: password-admin
```

Contoh data untuk membuat atau memperbarui project:

```json
{
  "title": "Website Profil",
  "category": "Web",
  "year": 2026,
  "desc": "Website profil yang responsif.",
  "tech": ["HTML", "CSS", "JavaScript"],
  "link": "https://example.com"
}
```

## Deploy

Aplikasi dapat dijalankan pada layanan hosting Node.js, misalnya Render:

1. Hubungkan repository ini sebagai **Web Service**.
2. Gunakan **Start Command** `node server.js`. Tidak ada build command atau instalasi dependensi.
3. Atur `ADMIN_PASSWORD` dengan password yang kuat dan `NODE_VERSION` ke `22.13.0` atau lebih baru.
4. Untuk mempertahankan database setelah deploy ulang, tambahkan persistent disk dan atur `DB_PATH` ke lokasi file pada disk tersebut, misalnya `/data/portofolio.db`.

Tanpa penyimpanan persisten, file database lokal dapat hilang ketika layanan hosting di-redeploy atau instance diganti.

## Struktur proyek

```text
.
├── data/
│   └── portofolio.db       # Dibuat otomatis saat server dijalankan
├── index.html              # Halaman portofolio
├── style.css               # Gaya dan tata letak
├── script.js               # Interaksi antarmuka dan komunikasi API
├── server.js               # Server HTTP, API, dan SQLite
├── package.json
└── README.md
```
