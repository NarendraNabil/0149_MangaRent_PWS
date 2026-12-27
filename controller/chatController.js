const { Genre, Manga, Volume, Rental, Wishlist } = require('../models');

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Ambil data live dari database sebagai bahan jawaban chatbot
async function buatKonteksDatabase(user) {
  const mangas = await Manga.findAll({
    include: [
      { model: Genre, as: 'genre', attributes: ['nama_genre'] },
      { model: Volume, as: 'volumes', attributes: ['nomor_volume', 'stok'] },
    ],
    order: [['judul', 'ASC']],
  });

  const daftarKatalog = mangas
    .map((m) => {
      const genre = m.genre ? m.genre.nama_genre : '-';
      const volList = (m.volumes || [])
        .map((v) => `Vol.${v.nomor_volume} (stok: ${v.stok})`)
        .join(', ');
      return `- ${m.judul} | Penulis: ${m.penulis} | Genre: ${genre} | Harga: Rp${Number(m.harga_sewa)}/hari | Volume: ${volList || 'belum ada'}`;
    })
    .join('\n');

  let infoUser = 'Pengguna belum login (mode tamu). Jika tanya riwayat sewa/wishlist, sarankan untuk login dulu.';

  // Jika user sudah login (mengirim token JWT), sertakan riwayat sewa & wishlist miliknya
  if (user) {
    const rentals = await Rental.findAll({
      where: { user_id: user.id },
      include: [
        {
          model: Volume,
          as: 'volume',
          attributes: ['nomor_volume'],
          include: [{ model: Manga, as: 'manga', attributes: ['judul'] }],
        },
      ],
      limit: 10,
    });

    const wishlists = await Wishlist.findAll({
      where: { user_id: user.id },
      include: [{ model: Manga, as: 'manga', attributes: ['judul'] }],
      limit: 10,
    });

    const teksRental = rentals.length
      ? rentals.map((r) => `- ${r.volume?.manga?.judul} Vol.${r.volume?.nomor_volume} (${r.durasi_hari} hari, Rp${Number(r.total_harga)}, status: ${r.status})`).join('\n')
      : '- Belum ada riwayat sewa.';

    const teksWishlist = wishlists.length
      ? wishlists.map((w) => `- ${w.manga?.judul}${w.catatan ? ` (${w.catatan})` : ''}`).join('\n')
      : '- Wishlist masih kosong.';

    infoUser = `Pengguna login sebagai ${user.nama} (${user.role}).\nRiwayat Sewa:\n${teksRental}\nWishlist:\n${teksWishlist}`;
  }

  return [
    'Kamu adalah MangaBot, asisten virtual aplikasi rental komik MangaRent.',
    'Jawab singkat, ramah, dan dalam Bahasa Indonesia hanya berdasarkan data berikut.',
    '',
    'KATALOG MANGA:',
    daftarKatalog || '- Katalog masih kosong.',
    '',
    'DATA PENGGUNA:',
    infoUser,
  ].join('\n');
}

// POST /api/chat — menerima pesan user lalu memanggil OpenRouter AI
async function chat(req, res, next) {
  try {
    const { message } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Pesan (message) wajib diisi.' });
    }

    const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        message: 'OPENROUTER_API_KEY belum diisi di file .env.',
      });
    }

    const systemPrompt = await buatKonteksDatabase(req.user);
    const model = process.env.OPENROUTER_MODEL || 'openrouter/free';

    // Panggil API eksternal OpenRouter menggunakan fetch bawaan Node.js
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'MangaRent PWS Chatbot',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message.trim() },
        ],
      }),
    });

    if (!response.ok) {
      return res.status(502).json({
        success: false,
        message: `Gagal menghubungi OpenRouter (HTTP ${response.status}).`,
      });
    }

    const result = await response.json();
    const reply = result?.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      return res.status(502).json({ success: false, message: 'OpenRouter tidak mengembalikan balasan.' });
    }

    return res.json({
      success: true,
      message: 'Balasan chatbot berhasil dibuat.',
      data: {
        reply,
        model: result.model || model,
        authenticated: Boolean(req.user),
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { chat };
