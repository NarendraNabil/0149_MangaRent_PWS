const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Ambil kunci rahasia JWT dari file .env
function getSecret() {
  return process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
}

// Cari user berdasarkan header x-api-key
async function cekApiKey(apiKey) {
  const user = await User.findOne({
    where: { api_key: apiKey },
    attributes: ['id', 'nama', 'email', 'role'],
  });
  if (!user) return null;
  return { id: user.id, nama: user.nama, email: user.email, role: user.role };
}

// Middleware wajib login: mendukung Authorization: Bearer <JWT> ATAU header x-api-key
async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const apiKey = req.headers['x-api-key'];

  // 1. Jika mengirim header Authorization: Bearer <token>
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = jwt.verify(token, getSecret());
      return next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Token JWT tidak valid atau sudah kedaluwarsa.',
      });
    }
  }

  // 2. Jika mengirim header x-api-key
  if (apiKey) {
    try {
      const user = await cekApiKey(String(apiKey).trim());
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'API Key tidak valid.',
        });
      }
      req.user = user;
      return next();
    } catch (err) {
      return next(err);
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Token JWT atau API Key (header x-api-key) tidak ditemukan. Silakan login terlebih dahulu.',
  });
}

// Middleware login opsional (khusus chatbot: boleh tanpa token/API Key, tapi kalau ada akan dibaca)
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const apiKey = req.headers['x-api-key'];

  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(authHeader.split(' ')[1], getSecret());
    } catch (err) {
      req.user = null;
    }
    return next();
  }

  if (apiKey) {
    try {
      req.user = await cekApiKey(String(apiKey).trim());
    } catch (err) {
      req.user = null;
    }
    return next();
  }

  req.user = null;
  return next();
}

// Middleware khusus Admin: menolak akses jika role bukan 'admin'
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak: khusus Admin.',
    });
  }
  return next();
}

module.exports = { verifyToken, optionalAuth, requireAdmin };
