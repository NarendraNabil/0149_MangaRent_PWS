// Menangani alamat URL yang tidak terdaftar (404)
function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
}

// Menangani error tak terduga agar server tidak crash dan selalu membalas JSON
function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Format JSON pada request body tidak valid.',
    });
  }

  console.error('Server error:', err.message);
  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan pada server.',
  });
}

module.exports = { notFoundHandler, errorHandler };
