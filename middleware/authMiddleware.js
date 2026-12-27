const jwt = require('jsonwebtoken');

// Ambil kunci rahasia JWT dari file .env
function getSecret() {
  return process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
}

// Middleware wajib login: mengecek header Authorization: Bearer <token>
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Token tidak ditemukan. Silakan login terlebih dahulu.',
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    // Jika token valid, simpan data user ke req.user agar bisa dipakai controller
    req.user = jwt.verify(token, getSecret());
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Token tidak valid atau sudah kedaluwarsa.',
    });
  }
}

// Middleware login opsional (khusus chatbot: boleh tanpa token, tapi kalau ada token akan dibaca)
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  try {
    req.user = jwt.verify(authHeader.split(' ')[1], getSecret());
  } catch (err) {
    req.user = null;
  }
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
