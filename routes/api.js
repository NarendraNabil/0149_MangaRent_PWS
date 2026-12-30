const express = require('express');
const db = require('../models');
const authController = require('../controller/authController');
const genreController = require('../controller/genreController');
const mangaController = require('../controller/mangaController');
const volumeController = require('../controller/volumeController');
const rentalController = require('../controller/rentalController');
const wishlistController = require('../controller/wishlistController');
const chatController = require('../controller/chatController');
const { verifyToken, optionalAuth, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// Cek koneksi server & PostgreSQL
router.get('/health', async (req, res) => {
  try {
    await db.sequelize.authenticate();
    return res.json({ success: true, message: 'Server & Database PostgreSQL terhubung.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Database belum terhubung.', error: err.message });
  }
});

// 1. Auth (Register, Login, Refresh Token, Logout, API Key)
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/refresh', authController.refresh);
router.post('/auth/logout', authController.logout);
router.get('/auth/api-key', verifyToken, authController.getApiKey);
router.post('/auth/api-key/regenerate', verifyToken, authController.regenerateApiKey);

// 2. Genres (CRUDS)
router.get('/genres', verifyToken, genreController.getAll);
router.post('/genres', verifyToken, requireAdmin, genreController.create);
router.put('/genres/:id', verifyToken, requireAdmin, genreController.update);
router.delete('/genres/:id', verifyToken, requireAdmin, genreController.remove);

// 3. Mangas (CRUDS)
router.get('/mangas', verifyToken, mangaController.getAll);
router.post('/mangas', verifyToken, requireAdmin, mangaController.create);
router.put('/mangas/:id', verifyToken, requireAdmin, mangaController.update);
router.delete('/mangas/:id', verifyToken, requireAdmin, mangaController.remove);

// 4. Volumes (CRUDS)
router.get('/volumes', verifyToken, volumeController.getAll);
router.post('/volumes', verifyToken, requireAdmin, volumeController.create);
router.put('/volumes/:id', verifyToken, requireAdmin, volumeController.update);
router.delete('/volumes/:id', verifyToken, requireAdmin, volumeController.remove);

// 5. Rentals (CRUDS — stok otomatis menyesuaikan)
router.get('/rentals', verifyToken, rentalController.getAll);
router.post('/rentals', verifyToken, rentalController.create);
router.put('/rentals/:id', verifyToken, requireAdmin, rentalController.update);
router.delete('/rentals/:id', verifyToken, requireAdmin, rentalController.remove);

// 6. Wishlists (CRUDS — milik user yang login)
router.get('/wishlists', verifyToken, wishlistController.getAll);
router.post('/wishlists', verifyToken, wishlistController.create);
router.put('/wishlists/:id', verifyToken, wishlistController.update);
router.delete('/wishlists/:id', verifyToken, wishlistController.remove);

// 7. Chatbot AI (OpenRouter + data katalog live)
router.post('/chat', optionalAuth, chatController.chat);

module.exports = router;
