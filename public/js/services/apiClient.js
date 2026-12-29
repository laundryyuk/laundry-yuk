/**
 * Satu pintu untuk semua permintaan ke backend.
 */
const API_URL = '/api';
let handleSessionExpired = () => {};

/** Mendaftarkan fungsi yang dipanggil saat sesi login sudah tidak berlaku. */
export function onSessionExpired(callback) {
  handleSessionExpired = callback;
}

/**
 * Mengirim permintaan dan mengembalikan { ok, status, data }.
 * status 0 berarti server tidak dapat dihubungi.
 */
export async function request(path, { method = 'GET', body } = {}) {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await response.json();

    if (response.status === 401 && !path.startsWith('/auth/')) handleSessionExpired();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: null };
  }
}
