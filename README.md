# 0149_MangaRent_PWS

Backend REST API dan Chatbot AI untuk sistem rental komik fisik **MangaRent** — Project Akhir Mata Kuliah **Pengembangan Web Service (PWS)**, selaras dengan aplikasi Android `0149_MangaRent`.

- **Nama:** Narendra Nabil Putra Wardana
- **NIM:** 20240140149
- **Tampilan Chatbot UI:** `/` (atau `/chat`)
- **Dokumentasi Swagger UI:** `/api-docs` (OpenAPI JSON: `/openapi.json`)

---

## Fitur Utama

1. **Autentikasi JWT:** Register, Login, Access Token, Refresh Token, Logout (`bcryptjs` + `jsonwebtoken`).
2. **Otorisasi Role (RBAC):** `admin` dan `member` (`verifyToken` via JWT atau `x-api-key`, serta `requireAdmin`).
3. **6 Entitas PostgreSQL Berelasi (Sequelize ORM):** `users`, `genres`, `mangas`, `volumes`, `rentals`, `wishlists`.
4. **5 Fitur CRUDS Lengkap** (*Create, Read, Update, Delete, Search*):
   - **Genres** (`/api/genres`)
   - **Mangas** (`/api/mangas`)
   - **Volumes** (`/api/volumes`)
   - **Rentals** (`/api/rentals` — stok otomatis berkurang/bertambah)
   - **Wishlists** (`/api/wishlists`)
5. **Dokumentasi Swagger / OpenAPI 3.0.3** (`/api-docs`) untuk uji coba seluruh 28 endpoint.
6. **Bonus Chatbot AI + Tampilan Web UI:** `POST /api/chat` terhubung ke **OpenRouter** dengan data live dari database + tampilan web di `/`.

---

## Struktur Folder

```text
0149_MangaRent_PWS/
├── config/          # Koneksi PostgreSQL (Supabase & lokal)
├── models/          # 6 Model Sequelize (User, Genre, Manga, Volume, Rental, Wishlist)
├── middleware/      # Cek JWT (authMiddleware.js) & penanganan error (errorHandler.js)
├── controller/      # Logika bisnis tiap fitur + Chatbot OpenRouter
├── routes/
│   └── api.js       # Daftar seluruh 28 endpoint REST API
├── docs/            # Swagger UI (/api-docs) & spesifikasi openapi.json
├── public/          # Tampilan web Chatbot (index.html, style.css, app.js) & sampul komik
├── database/        # DDL PostgreSQL & seed data awal (npm run seed)
├── tests/           # Smoke test otomatis (npm test)
├── index.js         # Entry point Express (siap lokal & Vercel)
└── vercel.json      # Konfigurasi deploy Vercel
```

---

## Cara Menjalankan di Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`, lalu isi `POSTGRES_URL` (Supabase), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, dan `OPENROUTER_API_KEY`.
3. Isi data awal ke database:
   ```bash
   npm run seed
   ```
   Akun demo:
   - Admin: `admin@mangarent.com` / `admin123`
   - Member: `member@mangarent.com` / `member123`
4. Jalankan server:
   ```bash
   npm start
   ```
5. Buka di browser:
   - Chatbot UI: `http://localhost:3000/`
   - Swagger UI: `http://localhost:3000/api-docs`
6. Jalankan test otomatis:
   ```bash
   npm test
   ```

---

## Daftar Endpoint (28 Endpoint)

- **Health:** `GET /api/health`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/api-key`, `POST /api/auth/api-key/regenerate`
- **Genres:** `GET /api/genres?q=`, `POST /api/genres`, `PUT /api/genres/:id`, `DELETE /api/genres/:id`
- **Mangas:** `GET /api/mangas?q=&genre_id=`, `POST /api/mangas`, `PUT /api/mangas/:id`, `DELETE /api/mangas/:id`
- **Volumes:** `GET /api/volumes?manga_id=&q=`, `POST /api/volumes`, `PUT /api/volumes/:id`, `DELETE /api/volumes/:id`
- **Rentals:** `GET /api/rentals?q=`, `POST /api/rentals`, `PUT /api/rentals/:id`, `DELETE /api/rentals/:id`
- **Wishlists:** `GET /api/wishlists?q=`, `POST /api/wishlists`, `PUT /api/wishlists/:id`, `DELETE /api/wishlists/:id`
- **Chatbot:** `POST /api/chat`

---

## Progress Mingguan (Weekly Progress)

- **Minggu 1 (15–20 Desember 2026):** Setup Express + PostgreSQL (Supabase), 6 Model Sequelize & relasi ERD, autentikasi JWT (Access & Refresh Token), RBAC (`admin`/`member`), serta CRUDS Genres, Mangas, dan Volumes.
- **Minggu 2 (25–29 Desember 2026):** Implementasi CRUDS Rentals (auto-stok) dan Wishlists, integrasi Chatbot OpenRouter + Web UI (`/`), dokumentasi Swagger UI (`/api-docs`), smoke test otomatis, dan deployment ke Vercel.
