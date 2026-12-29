/**
 * Pemeriksaan hak akses di server untuk setiap permintaan API.
 */
const SESSION_COOKIE = 'laundry_session';

function readSessionToken(req) {
  const cookies = (req.headers.cookie || '').split(';').map((item) => item.trim());
  const cookie = cookies.find((item) => item.startsWith(`${SESSION_COOKIE}=`));
  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : null;
}

function createAuthMiddleware(sessionStore) {
  /** Menolak permintaan tanpa sesi login yang sah. */
  function requireLogin(req, res, next) {
    const user = sessionStore.getUser(readSessionToken(req));
    if (!user) {
      return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu.' });
    }
    req.user = user;
    next();
  }

  /** Menolak pengguna yang bukan admin. Dipasang setelah requireLogin. */
  function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Akses ditolak: khusus Admin.' });
    }
    next();
  }

  return { requireLogin, requireAdmin };
}

module.exports = { SESSION_COOKIE, readSessionToken, createAuthMiddleware };
