/**
 * Format tanggal dan waktu Indonesia (WIB).
 */
/** Contoh hasil: "29 Des 2026, 20.35". */
export function formatDateTime(value) {
  const date = new Date(value);
  const options = { timeZone: 'Asia/Jakarta' };
  const day = date.toLocaleDateString('id-ID', { ...options, day: 'numeric', month: 'short', year: 'numeric' });
  const time = date.toLocaleTimeString('id-ID', { ...options, hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time}`;
}
