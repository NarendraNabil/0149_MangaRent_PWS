require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const connectDatabase = require('./config/db');
const swaggerRoutes = require('./docs/swagger');
const apiRoutes = require('./routes/api');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Middleware dasar agar server bisa menerima JSON dan diakses dari luar (CORS)
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sajikan tampilan web chatbot (folder public/) dan dokumentasi Swagger (/api-docs)
// Dipasang sebelum koneksi database supaya halaman web tetap cepat dibuka
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));
app.get('/chat', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});
app.use(swaggerRoutes);

// Hubungkan database otomatis saat pertama kali endpoint /api dipanggil (ramah Vercel)
let databaseReady = false;
let databasePromise = null;

app.use('/api', async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }
    return next();
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    databasePromise = null;
    return res.status(500).json({
      success: false,
      message: 'Gagal terhubung ke database.',
    });
  }
});

// Daftarkan seluruh endpoint REST API di bawah prefix /api
app.use('/api', apiRoutes);

// Penanganan endpoint tidak ditemukan (404) & error server
app.use(notFoundHandler);
app.use(errorHandler);

// Jalankan port lokal hanya jika file ini dijalankan langsung (bukan saat di-deploy ke Vercel)
if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
    console.log(`Chatbot UI : http://localhost:${port}/`);
    console.log(`Swagger UI : http://localhost:${port}/api-docs`);
  });
}

// Ekspor app agar bisa dijalankan oleh Vercel
module.exports = app;
