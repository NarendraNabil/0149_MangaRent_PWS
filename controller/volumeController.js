const { Op } = require('sequelize');
const { Volume, Manga } = require('../models');

// Format data volume agar menyertakan judul_manga & harga_sewa
function formatVolume(row) {
  return {
    id: row.id,
    manga_id: row.manga_id,
    nomor_volume: row.nomor_volume,
    stok: row.stok,
    judul_manga: row.manga ? row.manga.judul : null,
    harga_sewa: row.manga ? Number(row.manga.harga_sewa) : null,
  };
}

// GET /api/volumes?manga_id=...&q=... — melihat, filter manga, & cari volume
async function getAll(req, res, next) {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const where = {};

    if (req.query.manga_id) {
      where.manga_id = Number(req.query.manga_id);
    }

    const rows = await Volume.findAll({
      where,
      include: [{ model: Manga, as: 'manga', attributes: ['judul', 'harga_sewa'] }],
      order: [['manga_id', 'ASC'], ['nomor_volume', 'ASC']],
    });

    let hasil = rows.map(formatVolume);

    // Filter pencarian berdasarkan judul manga atau nomor volume
    if (q) {
      hasil = hasil.filter(
        (v) =>
          (v.judul_manga && v.judul_manga.toLowerCase().includes(q)) ||
          String(v.nomor_volume).includes(q)
      );
    }

    return res.json({ success: true, message: 'Data volume berhasil diambil.', data: hasil });
  } catch (err) {
    return next(err);
  }
}

// POST /api/volumes — menambah volume & stok (khusus Admin)
async function create(req, res, next) {
  try {
    const { manga_id, nomor_volume, stok } = req.body || {};
    const mId = Number(manga_id);
    const noVol = Number(nomor_volume);
    const qty = Number(stok);

    if (!mId || Number.isNaN(noVol) || noVol < 1 || Number.isNaN(qty) || qty < 0) {
      return res.status(400).json({
        success: false,
        message: 'manga_id wajib diisi, nomor_volume >= 1, dan stok >= 0.',
      });
    }

    const duplikat = await Volume.findOne({ where: { manga_id: mId, nomor_volume: noVol } });
    if (duplikat) {
      return res.status(400).json({
        success: false,
        message: `Volume ${noVol} untuk manga ini sudah ada.`,
      });
    }

    const created = await Volume.create({ manga_id: mId, nomor_volume: noVol, stok: qty });
    const dataLengkap = await Volume.findByPk(created.id, {
      include: [{ model: Manga, as: 'manga', attributes: ['judul', 'harga_sewa'] }],
    });

    return res.status(201).json({
      success: true,
      message: 'Volume berhasil ditambahkan.',
      data: formatVolume(dataLengkap),
    });
  } catch (err) {
    return next(err);
  }
}

// PUT /api/volumes/:id — mengubah data volume & stok (khusus Admin)
async function update(req, res, next) {
  try {
    const volume = await Volume.findByPk(req.params.id);
    if (!volume) {
      return res.status(404).json({ success: false, message: 'Volume tidak ditemukan.' });
    }

    const { manga_id, nomor_volume, stok } = req.body || {};
    const mId = Number(manga_id);
    const noVol = Number(nomor_volume);
    const qty = Number(stok);

    if (!mId || Number.isNaN(noVol) || noVol < 1 || Number.isNaN(qty) || qty < 0) {
      return res.status(400).json({
        success: false,
        message: 'manga_id wajib diisi, nomor_volume >= 1, dan stok >= 0.',
      });
    }

    const duplikat = await Volume.findOne({
      where: { manga_id: mId, nomor_volume: noVol, id: { [Op.ne]: volume.id } },
    });
    if (duplikat) {
      return res.status(400).json({
        success: false,
        message: `Volume ${noVol} untuk manga ini sudah ada.`,
      });
    }

    await volume.update({ manga_id: mId, nomor_volume: noVol, stok: qty });
    const dataLengkap = await Volume.findByPk(volume.id, {
      include: [{ model: Manga, as: 'manga', attributes: ['judul', 'harga_sewa'] }],
    });

    return res.json({
      success: true,
      message: 'Volume berhasil diperbarui.',
      data: formatVolume(dataLengkap),
    });
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/volumes/:id — menghapus volume (khusus Admin)
async function remove(req, res, next) {
  try {
    const volume = await Volume.findByPk(req.params.id);
    if (!volume) {
      return res.status(404).json({ success: false, message: 'Volume tidak ditemukan.' });
    }

    await volume.destroy();
    return res.json({ success: true, message: 'Volume berhasil dihapus.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAll, create, update, remove };
