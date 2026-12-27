const { Wishlist, Manga } = require('../models');

const WISHLIST_INCLUDE = [
  { model: Manga, as: 'manga', attributes: ['judul', 'penulis', 'harga_sewa', 'url_sampul'] },
];

function formatWishlist(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    manga_id: row.manga_id,
    catatan: row.catatan,
    judul_manga: row.manga ? row.manga.judul : null,
    penulis: row.manga ? row.manga.penulis : null,
    harga_sewa: row.manga ? Number(row.manga.harga_sewa) : null,
    url_sampul: row.manga ? row.manga.url_sampul : null,
  };
}

// GET /api/wishlists?q=... — melihat & mencari wishlist milik user yang login
async function getAll(req, res, next) {
  try {
    const q = (req.query.q || '').trim().toLowerCase();

    const rows = await Wishlist.findAll({
      where: { user_id: req.user.id },
      include: WISHLIST_INCLUDE,
      order: [['id', 'DESC']],
    });

    let hasil = rows.map(formatWishlist);

    if (q) {
      hasil = hasil.filter(
        (w) =>
          (w.judul_manga && w.judul_manga.toLowerCase().includes(q)) ||
          (w.penulis && w.penulis.toLowerCase().includes(q)) ||
          (w.catatan && w.catatan.toLowerCase().includes(q))
      );
    }

    return res.json({ success: true, message: 'Data wishlist berhasil diambil.', data: hasil });
  } catch (err) {
    return next(err);
  }
}

// POST /api/wishlists — menambah manga ke wishlist
async function create(req, res, next) {
  try {
    const { manga_id, catatan } = req.body || {};
    const mId = Number(manga_id);
    if (!mId) {
      return res.status(400).json({ success: false, message: 'manga_id wajib diisi.' });
    }

    const manga = await Manga.findByPk(mId);
    if (!manga) {
      return res.status(404).json({ success: false, message: 'Manga tidak ditemukan.' });
    }

    const sudahAda = await Wishlist.findOne({ where: { user_id: req.user.id, manga_id: mId } });
    if (sudahAda) {
      return res.status(400).json({ success: false, message: 'Manga sudah ada di wishlist.' });
    }

    const created = await Wishlist.create({
      user_id: req.user.id,
      manga_id: mId,
      catatan: catatan ? String(catatan).trim() : null,
    });

    const dataLengkap = await Wishlist.findByPk(created.id, { include: WISHLIST_INCLUDE });
    return res.status(201).json({
      success: true,
      message: 'Manga berhasil ditambahkan ke wishlist.',
      data: formatWishlist(dataLengkap),
    });
  } catch (err) {
    return next(err);
  }
}

// PUT /api/wishlists/:id — mengubah catatan wishlist milik sendiri
async function update(req, res, next) {
  try {
    const item = await Wishlist.findOne({
      where: { id: req.params.id, user_id: req.user.id },
      include: WISHLIST_INCLUDE,
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item wishlist tidak ditemukan.' });
    }

    const { catatan } = req.body || {};
    await item.update({ catatan: catatan ? String(catatan).trim() : null });

    return res.json({
      success: true,
      message: 'Catatan wishlist berhasil diperbarui.',
      data: formatWishlist(item),
    });
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/wishlists/:id — menghapus item dari wishlist milik sendiri
async function remove(req, res, next) {
  try {
    const item = await Wishlist.findOne({
      where: { id: req.params.id, user_id: req.user.id },
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item wishlist tidak ditemukan.' });
    }

    await item.destroy();
    return res.json({ success: true, message: 'Item berhasil dihapus dari wishlist.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAll, create, update, remove };
