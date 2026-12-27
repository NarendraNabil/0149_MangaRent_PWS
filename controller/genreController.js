const { Op } = require('sequelize');
const { Genre, Manga } = require('../models');

// GET /api/genres?q=... — menampilkan semua genre + fitur pencarian (Search)
async function getAll(req, res, next) {
  try {
    const q = (req.query.q || '').trim();
    const where = {};

    // Jika ada query ?q=..., cari berdasarkan nama_genre atau deskripsi (tidak peka huruf besar/kecil)
    if (q) {
      where[Op.or] = [
        { nama_genre: { [Op.iLike]: `%${q}%` } },
        { deskripsi: { [Op.iLike]: `%${q}%` } },
      ];
    }

    const genres = await Genre.findAll({
      where,
      order: [['nama_genre', 'ASC']],
    });

    return res.json({ success: true, message: 'Data genre berhasil diambil.', data: genres });
  } catch (err) {
    return next(err);
  }
}

// POST /api/genres — menambah genre baru (khusus Admin)
async function create(req, res, next) {
  try {
    const { nama_genre, deskripsi } = req.body || {};
    if (!nama_genre || !String(nama_genre).trim()) {
      return res.status(400).json({ success: false, message: 'Nama genre wajib diisi.' });
    }

    const cleanName = String(nama_genre).trim();
    const duplikat = await Genre.findOne({ where: { nama_genre: { [Op.iLike]: cleanName } } });
    if (duplikat) {
      return res.status(400).json({ success: false, message: 'Nama genre sudah ada.' });
    }

    const genre = await Genre.create({
      nama_genre: cleanName,
      deskripsi: deskripsi ? String(deskripsi).trim() : null,
    });

    return res.status(201).json({ success: true, message: 'Genre berhasil ditambahkan.', data: genre });
  } catch (err) {
    return next(err);
  }
}

// PUT /api/genres/:id — mengubah data genre (khusus Admin)
async function update(req, res, next) {
  try {
    const genre = await Genre.findByPk(req.params.id);
    if (!genre) {
      return res.status(404).json({ success: false, message: 'Genre tidak ditemukan.' });
    }

    const { nama_genre, deskripsi } = req.body || {};
    if (!nama_genre || !String(nama_genre).trim()) {
      return res.status(400).json({ success: false, message: 'Nama genre wajib diisi.' });
    }

    await genre.update({
      nama_genre: String(nama_genre).trim(),
      deskripsi: deskripsi ? String(deskripsi).trim() : null,
    });

    return res.json({ success: true, message: 'Genre berhasil diperbarui.', data: genre });
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/genres/:id — menghapus genre (khusus Admin)
async function remove(req, res, next) {
  try {
    const genre = await Genre.findByPk(req.params.id);
    if (!genre) {
      return res.status(404).json({ success: false, message: 'Genre tidak ditemukan.' });
    }

    // Cegah penghapusan jika genre masih dipakai oleh data manga
    const masihDipakai = await Manga.count({ where: { genre_id: genre.id } });
    if (masihDipakai > 0) {
      return res.status(400).json({
        success: false,
        message: 'Genre tidak dapat dihapus karena masih digunakan oleh manga.',
      });
    }

    await genre.destroy();
    return res.json({ success: true, message: 'Genre berhasil dihapus.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAll, create, update, remove };
