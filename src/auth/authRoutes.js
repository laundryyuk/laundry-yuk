/**
 * Endpoint /api/auth: login, register, logout, dan cek sesi.
 */
const express = require('express');
const { SESSION_COOKIE, readSessionToken } = require('./authMiddleware');
const { SESSION_DURATION_MS } = require('./sessionStore');

const COOKIE_OPTIONS = { httpOnly: true, sameSite: 'strict', path: '/' };

function createAuthRoutes({ authService, sessionStore, requireLogin }) {
  const router = express.Router();

  const sendFailure = (res, { status, errors }) =>
    res.status(status).json({ success: false, message: Object.values(errors)[0], errors });

  router.post('/login', async (req, res, next) => {
    try {
      const result = await authService.login(req.body);
      if (!result.success) return sendFailure(res, result);

      const token = sessionStore.create(result.user);
      res.cookie(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: SESSION_DURATION_MS });
      res.json({ success: true, user: result.user });
    } catch (error) {
      next(error);
    }
  });

  router.post('/register', async (req, res, next) => {
    try {
      const result = await authService.register(req.body);
      if (!result.success) return sendFailure(res, result);
      res.status(201).json({ success: true, message: 'Pendaftaran berhasil.', user: result.user });
    } catch (error) {
      next(error);
    }
  });

  router.post('/logout', (req, res) => {
    sessionStore.remove(readSessionToken(req));
    res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
    res.json({ success: true });
  });

  router.get('/me', requireLogin, (req, res) => {
    res.json({ success: true, user: req.user });
  });

  return router;
}

module.exports = { createAuthRoutes };
