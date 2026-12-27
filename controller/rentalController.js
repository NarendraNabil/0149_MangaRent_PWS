const { Rental, User, Volume, Manga } = require('../models');

// Relasi yang selalu ikut diambil saat menampilkan data transaksi sewa
const RENTAL_INCLUDE = [
  { model: User, as: 'user', attributes: ['nama'] },
  {
    model: Volume,
    as: 'volume',
    attributes: ['nomor_volume'],
    include: [{ model: Manga, as: 'manga', attributes: ['judul'] }],
  },
];

function formatRental(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    volume_id: row.volume_id,
    durasi_hari: row.durasi_hari,
    total_harga: Number(row.total_harga),
    status: row.status,
    tanggal_sewa: row.tanggal_sewa,
    nama_user: row.user ? row.user.nama : null,
    judul_manga: row.volume && row.volume.manga ? row.volume.manga.judul : null,
    nomor_volume: row.volume ? row.volume.nomor_volume : null,
  };
}

// GET /api/rentals?q=... — Member hanya lihat miliknya, Admin lihat semua
async function getAll(req, res, next) {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const where = {};

    if (req.user.role === 'member') {
      where.user_id = req.user.id;
    }

    const rows = await Rental.findAll({
      where,
      include: RENTAL_INCLUDE,
      order: [['tanggal_sewa', 'DESC']],
    });

    let hasil = rows.map(formatRental);

    if (q) {
      hasil = hasil.filter(
        (r) =>
          (r.judul_manga && r.judul_manga.toLowerCase().includes(q)) ||
          (r.nama_user && r.nama_user.toLowerCase().includes(q)) ||
          r.status.toLowerCase().includes(q)
      );
    }

    return res.json({ success: true, message: 'Data transaksi sewa berhasil diambil.', data: hasil });
  } catch (err) {
    return next(err);
  }
}

// POST /api/rentals — buat transaksi sewa baru (stok volume otomatis berkurang 1)
async function create(req, res, next) {
  try {
    const { volume_id, durasi_hari } = req.body || {};
    const volId = Number(volume_id);
    const durasi = Number(durasi_hari);

    if (!volId || Number.isNaN(durasi) || durasi < 1) {
      return res.status(400).json({
        success: false,
        message: 'volume_id wajib diisi dan durasi_hari minimal 1 hari.',
      });
    }

    const volume = await Volume.findByPk(volId, {
      include: [{ model: Manga, as: 'manga', attributes: ['harga_sewa'] }],
    });
    if (!volume) {
      return res.status(404).json({ success: false, message: 'Volume tidak ditemukan.' });
    }

    if (volume.stok <= 0) {
      return res.status(400).json({ success: false, message: 'Stok volume habis.' });
    }

    // Hitung total harga otomatis dan kurangi stok volume
    const totalHarga = Number(volume.manga.harga_sewa) * durasi;
    await volume.update({ stok: volume.stok - 1 });

    const created = await Rental.create({
      user_id: req.user.id,
      volume_id: volId,
      durasi_hari: durasi,
      total_harga: totalHarga,
      status: 'Dipinjam',
    });

    const dataLengkap = await Rental.findByPk(created.id, { include: RENTAL_INCLUDE });
    return res.status(201).json({
      success: true,
      message: 'Transaksi sewa berhasil dibuat.',
      data: formatRental(dataLengkap),
    });
  } catch (err) {
    return next(err);
  }
}

// PUT /api/rentals/:id — ubah status Dipinjam/Dikembalikan (khusus Admin, stok otomatis menyesuaikan)
async function update(req, res, next) {
  try {
    const rental = await Rental.findByPk(req.params.id);
    if (!rental) {
      return res.status(404).json({ success: false, message: 'Transaksi sewa tidak ditemukan.' });
    }

    const { status } = req.body || {};
    if (status !== 'Dipinjam' && status !== 'Dikembalikan') {
      return res.status(400).json({
        success: false,
        message: "Status harus 'Dipinjam' atau 'Dikembalikan'.",
      });
    }

    const volume = await Volume.findByPk(rental.volume_id);

    // Jika berubah dari Dipinjam -> Dikembalikan, tambah stok 1
    if (rental.status === 'Dipinjam' && status === 'Dikembalikan' && volume) {
      await volume.update({ stok: volume.stok + 1 });
    }
    // Jika berubah dari Dikembalikan -> Dipinjam, kurangi stok 1 (jika masih ada)
    if (rental.status === 'Dikembalikan' && status === 'Dipinjam') {
      if (!volume || volume.stok <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Stok volume habis, tidak dapat mengubah status menjadi Dipinjam.',
        });
      }
      await volume.update({ stok: volume.stok - 1 });
    }

    await rental.update({ status });
    const dataLengkap = await Rental.findByPk(rental.id, { include: RENTAL_INCLUDE });

    return res.json({
      success: true,
      message: 'Status transaksi sewa berhasil diperbarui.',
      data: formatRental(dataLengkap),
    });
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/rentals/:id — hapus transaksi (khusus Admin, stok kembali jika masih Dipinjam)
async function remove(req, res, next) {
  try {
    const rental = await Rental.findByPk(req.params.id);
    if (!rental) {
      return res.status(404).json({ success: false, message: 'Transaksi sewa tidak ditemukan.' });
    }

    if (rental.status === 'Dipinjam') {
      const volume = await Volume.findByPk(rental.volume_id);
      if (volume) {
        await volume.update({ stok: volume.stok + 1 });
      }
    }

    await rental.destroy();
    return res.json({ success: true, message: 'Transaksi sewa berhasil dihapus.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAll, create, update, remove };
