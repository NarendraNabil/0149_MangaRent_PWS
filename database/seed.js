require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const connectDatabase = require('../config/db');
const { sequelize, User, Genre, Manga, Volume } = require('../models');

function buatApiKey() {
  return 'mr_' + crypto.randomBytes(16).toString('hex');
}

async function seed() {
  try {
    await connectDatabase();

    // 1. Seed akun demo Admin & Member (idempoten) + API Key
    const adminHash = await bcrypt.hash('admin123', 10);
    const [adminUser] = await User.findOrCreate({
      where: { email: 'admin@mangarent.com' },
      defaults: {
        nama: 'Admin MangaRent',
        email: 'admin@mangarent.com',
        password: adminHash,
        role: 'admin',
        api_key: buatApiKey(),
      },
    });
    if (!adminUser.api_key) {
      await adminUser.update({ api_key: buatApiKey() });
    }

    const memberHash = await bcrypt.hash('member123', 10);
    const [memberUser] = await User.findOrCreate({
      where: { email: 'member@mangarent.com' },
      defaults: {
        nama: 'Narendra Member',
        email: 'member@mangarent.com',
        password: memberHash,
        role: 'member',
        api_key: buatApiKey(),
      },
    });
    if (!memberUser.api_key) {
      await memberUser.update({ api_key: buatApiKey() });
    }

    // 2. Seed 4 Genre utama
    const genreData = [
      {
        nama_genre: 'Action',
        deskripsi: 'Komik dengan adegan pertarungan, petualangan, dan ketegangan tinggi.',
      },
      {
        nama_genre: 'Fantasy',
        deskripsi: 'Komik berlatar dunia sihir, monster, dan petualangan imajinatif.',
      },
      {
        nama_genre: 'Slice of Life',
        deskripsi: 'Komik bertema kehidupan sehari-hari yang ringan dan hangat.',
      },
      {
        nama_genre: 'Mystery',
        deskripsi: 'Komik bertema teka-teki, penyelidikan, dan pemecahan kasus.',
      },
    ];

    const genreMap = {};
    for (const g of genreData) {
      const [row] = await Genre.findOrCreate({
        where: { nama_genre: g.nama_genre },
        defaults: g,
      });
      genreMap[g.nama_genre] = row;
    }

    // 3. Seed 4 Manga utama
    const mangaData = [
      {
        genre_id: genreMap['Action'].id,
        judul: 'One Piece',
        penulis: 'Eiichiro Oda',
        deskripsi:
          'Petualangan Monkey D. Luffy dan kru Topi Jerami mencari harta karun One Piece.',
        harga_sewa: 5000,
        url_sampul: '/covers/onepiece.jpeg',
      },
      {
        genre_id: genreMap['Fantasy'].id,
        judul: "Frieren: Beyond Journey's End",
        penulis: 'Kanehito Yamada',
        deskripsi:
          'Perjalanan elf penyihir Frieren setelah kelompok pahlawan mengalahkan Raja Iblis.',
        harga_sewa: 6000,
        url_sampul: '/covers/frieren.jpeg',
      },
      {
        genre_id: genreMap['Slice of Life'].id,
        judul: 'Spy x Family',
        penulis: 'Tatsuya Endo',
        deskripsi:
          'Keluarga palsu yang terdiri dari mata-mata, pembunuh bayaran, dan telepati.',
        harga_sewa: 5000,
        url_sampul: '/covers/spyxfamily.jpeg',
      },
      {
        genre_id: genreMap['Mystery'].id,
        judul: 'Detective Conan',
        penulis: 'Gosho Aoyama',
        deskripsi:
          'Detektif SMA yang tubuhnya mengecil memecahkan berbagai kasus misteri.',
        harga_sewa: 4500,
        url_sampul: '/covers/conan.jpeg',
      },
    ];

    const mangaMap = {};
    for (const m of mangaData) {
      const [row] = await Manga.findOrCreate({
        where: { judul: m.judul },
        defaults: m,
      });
      mangaMap[m.judul] = row;
    }

    // 4. Seed 5 Volume awal
    const volumeData = [
      { manga_id: mangaMap['One Piece'].id, nomor_volume: 1, stok: 5 },
      { manga_id: mangaMap['One Piece'].id, nomor_volume: 2, stok: 4 },
      { manga_id: mangaMap["Frieren: Beyond Journey's End"].id, nomor_volume: 1, stok: 3 },
      { manga_id: mangaMap['Spy x Family'].id, nomor_volume: 1, stok: 6 },
      { manga_id: mangaMap['Detective Conan'].id, nomor_volume: 1, stok: 4 },
    ];

    for (const v of volumeData) {
      await Volume.findOrCreate({
        where: { manga_id: v.manga_id, nomor_volume: v.nomor_volume },
        defaults: v,
      });
    }

    console.log('Seed data MangaRent PWS selesai!');
    console.log('Akun demo Admin : admin@mangarent.com / admin123');
    console.log('Akun demo Member: member@mangarent.com / member123');
  } catch (err) {
    console.error('Gagal melakukan seed database:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seed();
