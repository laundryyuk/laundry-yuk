/**
 * Admin Configuration
 * Akun admin berasal dari konfigurasi sistem (.env), bukan dari Register.
 */
const { normalizeUsername } = require('../validation/accountValidation');

/** Membaca akun admin dari environment. Server tidak boleh jalan tanpa akun admin. */
function loadAdminConfig(env = process.env) {
  const username = normalizeUsername(env.ADMIN_USERNAME);
  const password = env.ADMIN_PASSWORD || '';

  if (!username || !password) {
    throw new Error(
      'ADMIN_USERNAME dan ADMIN_PASSWORD belum diatur. Salin .env.example menjadi .env, lalu isi keduanya.'
    );
  }

  return { username, password, name: env.ADMIN_NAME || 'Administrator Laundry Yuk' };
}

module.exports = { loadAdminConfig };
