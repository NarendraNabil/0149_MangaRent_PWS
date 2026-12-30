const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAccessSecret() {
  return process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
}

function getRefreshSecret() {
  return process.env.JWT_REFRESH_SECRET || getAccessSecret();
}

// Buat API Key unik untuk setiap user dengan awalan "mr_"
function buatApiKey() {
  return 'mr_' + crypto.randomBytes(16).toString('hex');
}

// POST /api/auth/register — mendaftarkan akun baru (admin atau member) + otomatis buat API Key
async function register(req, res, next) {
  try {
    const { nama, email, password, role } = req.body || {};

    if (!nama || !String(nama).trim() || !email || !String(email).trim() || !password) {
      return res.status(400).json({ success: false, message: 'Nama, email, dan password wajib diisi.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Format email tidak valid.' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password minimal 6 karakter.' });
    }

    const existing = await User.findOne({ where: { email: cleanEmail } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email sudah terdaftar.' });
    }

    // Password di-hash dengan bcrypt sebelum disimpan ke database
    const hashedPassword = await bcrypt.hash(String(password), 10);
    const userRole = role === 'admin' ? 'admin' : 'member';
    const apiKey = buatApiKey();

    const user = await User.create({
      nama: String(nama).trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: userRole,
      api_key: apiKey,
    });

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil. Silakan login.',
      data: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
        api_key: user.api_key,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/auth/login — cek email & password, lalu kirim accessToken, refreshToken, dan apiKey
async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!email || !String(email).trim() || !password) {
      return res.status(400).json({ success: false, message: 'Email dan password wajib diisi.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Format email tidak valid.' });
    }

    const user = await User.findOne({ where: { email: cleanEmail } });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const passwordCocok = await bcrypt.compare(String(password), user.password);
    if (!passwordCocok) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const dataUser = { id: user.id, nama: user.nama, email: user.email, role: user.role };

    // Buat Access Token (berumur pendek) dan Refresh Token (berumur lebih panjang)
    const accessToken = jwt.sign(dataUser, getAccessSecret(), {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '1h',
    });
    const refreshToken = jwt.sign({ id: user.id, email: user.email }, getRefreshSecret(), {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    });

    // Pastikan user lama juga otomatis punya API Key
    const apiKey = user.api_key || buatApiKey();
    await user.update({ refresh_token: refreshToken, api_key: apiKey });

    return res.json({
      success: true,
      message: 'Login berhasil.',
      data: { accessToken, refreshToken, apiKey, user: dataUser },
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/auth/refresh — membuat accessToken baru memakai refreshToken
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'Refresh token wajib dikirim.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, getRefreshSecret());
    } catch (err) {
      return res.status(401).json({ success: false, message: 'Refresh token tidak valid atau kedaluwarsa.' });
    }

    const user = await User.findOne({
      where: { id: decoded.id, refresh_token: refreshToken },
    });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Sesi refresh token tidak ditemukan.' });
    }

    const newAccessToken = jwt.sign(
      { id: user.id, nama: user.nama, email: user.email, role: user.role },
      getAccessSecret(),
      { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '1h' }
    );

    return res.json({
      success: true,
      message: 'Access token berhasil diperbarui.',
      data: { accessToken: newAccessToken },
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/auth/logout — menghapus refresh_token sesi di database
async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body || {};
    if (refreshToken) {
      await User.update({ refresh_token: null }, { where: { refresh_token: refreshToken } });
    }
    return res.json({ success: true, message: 'Logout berhasil.' });
  } catch (err) {
    return next(err);
  }
}

// GET /api/auth/api-key — melihat API Key milik user yang sedang login
async function getApiKey(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    // Jika belum punya API Key, buatkan otomatis
    if (!user.api_key) {
      await user.update({ api_key: buatApiKey() });
    }

    return res.json({
      success: true,
      message: 'API Key berhasil diambil.',
      data: { api_key: user.api_key },
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/auth/api-key/regenerate — membuat ulang (reset) API Key baru
async function regenerateApiKey(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    const apiKeyBaru = buatApiKey();
    await user.update({ api_key: apiKeyBaru });

    return res.json({
      success: true,
      message: 'API Key berhasil dibuat ulang.',
      data: { api_key: apiKeyBaru },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, refresh, logout, getApiKey, regenerateApiKey };
