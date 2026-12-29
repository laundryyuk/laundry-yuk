/**
 * Authentication (sisi browser)
 * Menyimpan pengguna aktif. Role selalu berasal dari server.
 */
import { request } from './apiClient.js';

const CONNECTION_ERROR = 'Server tidak dapat dihubungi. Jalankan aplikasi lewat start.bat atau npm start.';
let currentUser = null;

export const getCurrentUser = () => currentUser;
export const clearCurrentUser = () => { currentUser = null; };

/** Menyamakan bentuk hasil: { success, user, errors, message }. */
function toResult({ ok, data }) {
  if (ok) return { success: true, user: data.user };
  return {
    success: false,
    errors: data?.errors || {},
    message: data?.message || CONNECTION_ERROR
  };
}

/** Memulihkan sesi login saat halaman dibuka atau dimuat ulang. */
export async function restoreSession() {
  const { ok, data } = await request('/auth/me');
  currentUser = ok ? data.user : null;
}

export async function login(username, password) {
  const result = toResult(await request('/auth/login', { method: 'POST', body: { username, password } }));
  if (result.success) currentUser = result.user;
  return result;
}

export async function register(account) {
  return toResult(await request('/auth/register', { method: 'POST', body: account }));
}

/** Mengembalikan false jika server gagal dihubungi, karena sesi di server masih aktif. */
export async function logout() {
  const { ok } = await request('/auth/logout', { method: 'POST' });
  if (ok) clearCurrentUser();
  return ok;
}
