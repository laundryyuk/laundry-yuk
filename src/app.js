/**
 * Merangkai semua modul backend menjadi satu aplikasi Express.
 */
const express = require('express');
const cors = require('cors');
const path = require('path');

const { createJsonStorage } = require('./storage/jsonStorage');
const { createUserService } = require('./users/userService');
const { createAuthService } = require('./auth/authService');
const { createSessionStore } = require('./auth/sessionStore');
const { createAuthMiddleware } = require('./auth/authMiddleware');
const { createAuthRoutes } = require('./auth/authRoutes');
const { createOrderService } = require('./orders/orderService');
const { createOrderRoutes } = require('./orders/orderRoutes');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp({ admin, accountsFile, ordersFile }) {
  const app = express();

  const userService = createUserService(createJsonStorage(accountsFile));
  const authService = createAuthService({ userService, admin });
  const orderService = createOrderService(createJsonStorage(ordersFile));
  const sessionStore = createSessionStore();
  const { requireLogin, requireAdmin } = createAuthMiddleware(sessionStore);

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Hanya folder public yang bisa dibuka dari browser, jadi data akun dan .env tetap tertutup.
  app.use(express.static(PUBLIC_DIR));

  app.get('/api/status', (req, res) => {
    res.json({ status: 'online', timestamp: new Date().toISOString() });
  });
  app.use('/api/auth', createAuthRoutes({ authService, sessionStore, requireLogin }));
  app.use('/api/orders', requireLogin, createOrderRoutes({ orderService, requireAdmin }));

  // Fallback: kirim index.html untuk alamat web yang tidak dikenal
  app.get('*', (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });

  // Penanganan error: detail hanya dicatat di server
  app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  });

  return app;
}

module.exports = { createApp };
