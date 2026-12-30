-- ==========================================================
-- Database Schema PostgreSQL (Supabase) — 0149_MangaRent_PWS
-- Selaras dengan 6 Model Sequelize & ERD Aplikasi PAM MangaRent
-- ==========================================================

DO $$ BEGIN
    CREATE TYPE enum_users_role AS ENUM ('admin', 'member');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE enum_rentals_status AS ENUM ('Dipinjam', 'Dikembalikan');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. Tabel users
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role enum_users_role NOT NULL DEFAULT 'member',
    refresh_token TEXT NULL,
    api_key VARCHAR(100) UNIQUE NULL
);

-- 2. Tabel genres
CREATE TABLE IF NOT EXISTS genres (
    id SERIAL PRIMARY KEY,
    nama_genre VARCHAR(50) NOT NULL UNIQUE,
    deskripsi TEXT NULL
);

-- 3. Tabel mangas
CREATE TABLE IF NOT EXISTS mangas (
    id SERIAL PRIMARY KEY,
    genre_id INTEGER NOT NULL REFERENCES genres(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    judul VARCHAR(150) NOT NULL,
    penulis VARCHAR(100) NOT NULL,
    deskripsi TEXT NULL,
    harga_sewa NUMERIC(10, 2) NOT NULL DEFAULT 5000.00,
    url_sampul VARCHAR(500) NULL
);

-- 4. Tabel volumes
CREATE TABLE IF NOT EXISTS volumes (
    id SERIAL PRIMARY KEY,
    manga_id INTEGER NOT NULL REFERENCES mangas(id) ON DELETE CASCADE ON UPDATE CASCADE,
    nomor_volume INTEGER NOT NULL,
    stok INTEGER NOT NULL DEFAULT 0
);

-- 5. Tabel rentals
CREATE TABLE IF NOT EXISTS rentals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    volume_id INTEGER NOT NULL REFERENCES volumes(id) ON DELETE CASCADE ON UPDATE CASCADE,
    durasi_hari INTEGER NOT NULL DEFAULT 1,
    total_harga NUMERIC(10, 2) NOT NULL,
    status enum_rentals_status NOT NULL DEFAULT 'Dipinjam',
    tanggal_sewa TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Tabel wishlists
CREATE TABLE IF NOT EXISTS wishlists (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    manga_id INTEGER NOT NULL REFERENCES mangas(id) ON DELETE CASCADE ON UPDATE CASCADE,
    catatan TEXT NULL
);
