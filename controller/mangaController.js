const { Manga, Genre } = require('../models');

// Ubah data Sequelize menjadi format JSON datar agar cocok dengan aplikasi Android PAM
function formatManga(row) {
  return {
    id: row.id,
    genre_id: row.genre_id,
    judul: row.judul,
    penulis: row.penulis,
    deskripsi: row.deskripsi,
    harga_sewa: Number(row.harga_sewa),
    url_sampul: row.url_sampul,
    nama_genre: row.genre ? row.genre.nama_genre : null,
  };
}

// GET /api/mangas?q=...&genre_id=... — melihat, filter genre, & cari manga
async function getAll(req, res, next) {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const where = {};

    if (req.query.genre_id) {
      where.genre_id = Number(req.query.genre_id);
    }

    const rows = await Manga.findAll({
      where,
      include: [{ model: Genre, as: 'genre', attributes: ['nama_genre'] }],
      order: [['id', 'DESC']],
    });

    let hasil = rows.map(formatManga);

    // Filter pencarian sederhana berdasarkan judul, penulis, atau nama genre
    if (q) {
      hasil = hasil.filter(
        (m) =>
          m.judul.toLowerCase().includes(q) ||
          m.penulis.toLowerCase().includes(q) ||
          (m.nama_genre && m.nama_genre.toLowerCase().includes(q))
      );
    }

    return res.json({ success: true, message: 'Data manga berhasil diambil.', data: hasil });
  } catch (err) {
    return next(err);
  }
}

// POST /api/mangas — menambah manga baru (khusus Admin)
async function create(req, res, next) {
  try {
    const { genre_id, judul, penulis, deskripsi, harga_sewa, url_sampul } = req.body || {};

    if (!genre_id || !judul || !String(judul).trim() || !penulis || !String(penulis).trim()) {
      return res.status(400).json({ success: false, message: 'Genre, judul, dan penulis wajib diisi.' });
    }

    const harga = Number(harga_sewa);
    if (Number.isNaN(harga) || harga < 0) {
      return res.status(400).json({ success: false, message: 'Harga sewa harus berupa angka >= 0.' });
    }

    const genre = await Genre.findByPk(genre_id);
    if (!genre) {
      return res.status(404).json({ success: false, message: 'Genre tidak ditemukan.' });
    }

    const created = await Manga.create({
      genre_id: Number(genre_id),
      judul: String(judul).trim(),
      penulis: String(penulis).trim(),
      deskripsi: deskripsi ? String(deskripsi).trim() : null,
      harga_sewa: harga,
      url_sampul: url_sampul ? String(url_sampul).trim() : null,
    });

    const dataLengkap = await Manga.findByPk(created.id, {
      include: [{ model: Genre, as: 'genre', attributes: ['nama_genre'] }],
    });

    return res.status(201).json({
      success: true,
      message: 'Manga berhasil ditambahkan.',
      data: formatManga(dataLengkap),
    });
  } catch (err) {
    return next(err);
  }
}

// PUT /api/mangas/:id — mengubah data manga (khusus Admin)
async function update(req, res, next) {
  try {
    const manga = await Manga.findByPk(req.params.id);
    if (!manga) {
      return res.status(404).json({ success: false, message: 'Manga tidak ditemukan.' });
    }

    const { genre_id, judul, penulis, deskripsi, harga_sewa, url_sampul } = req.body || {};
    if (!genre_id || !judul || !String(judul).trim() || !penulis || !String(penulis).trim()) {
      return res.status(400).json({ success: false, message: 'Genre, judul, dan penulis wajib diisi.' });
    }

    const harga = Number(harga_sewa);
    if (Number.isNaN(harga) || harga < 0) {
      return res.status(400).json({ success: false, message: 'Harga sewa harus berupa angka >= 0.' });
    }

    await manga.update({
      genre_id: Number(genre_id),
      judul: String(judul).trim(),
      penulis: String(penulis).trim(),
      deskripsi: deskripsi ? String(deskripsi).trim() : null,
      harga_sewa: harga,
      url_sampul: url_sampul ? String(url_sampul).trim() : null,
    });

    const dataLengkap = await Manga.findByPk(manga.id, {
      include: [{ model: Genre, as: 'genre', attributes: ['nama_genre'] }],
    });

    return res.json({
      success: true,
      message: 'Manga berhasil diperbarui.',
      data: formatManga(dataLengkap),
    });
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/mangas/:id — menghapus manga (khusus Admin)
async function remove(req, res, next) {
  try {
    const manga = await Manga.findByPk(req.params.id);
    if (!manga) {
      return res.status(404).json({ success: false, message: 'Manga tidak ditemukan.' });
    }

    await manga.destroy();
    return res.json({ success: true, message: 'Manga berhasil dihapus.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAll, create, update, remove };
