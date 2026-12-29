/**
 * Menyimpan sesi login dengan token bertanda tangan HMAC-SHA256.
 * Browser hanya memegang token yang ditandatangani server, sehingga role tidak bisa dipalsukan
 * dan sesi tetap sah walau server serverless berpindah instance (jika SESSION_SECRET diatur).
 */
const { createHmac, randomBytes, timingSafeEqual } = require('crypto');

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

function createSessionStore(secret = process.env.SESSION_SECRET || randomBytes(32).toString('hex')) {
  const revoked = new Set();

  function sign(payload) {
    return createHmac('sha256', secret).update(payload).digest('base64url');
  }

  function create(user) {
    const payload = Buffer.from(
      JSON.stringify({ user, expiresAt: Date.now() + SESSION_DURATION_MS })
    ).toString('base64url');
    return `${payload}.${sign(payload)}`;
  }

  function getUser(token) {
    if (!token || typeof token !== 'string' || revoked.has(token)) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [payload, signature] = parts;
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

    try {
      const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (!session || session.expiresAt < Date.now()) return null;
      return session.user;
    } catch {
      return null;
    }
  }

  const remove = (token) => {
    if (!token) return false;
    revoked.add(token);
    return true;
  };

  return { create, getUser, remove };
}

module.exports = { createSessionStore, SESSION_DURATION_MS };
