/**
 * Halaman Dashboard Admin.
 */
export function setupAdminHubPage({ navigate }) {
  // Tombol berada di dalam kartu, jadi klik tombol ikut ditangani oleh kartunya.
  document.getElementById('cardGoAdminOrders').addEventListener('click', () => navigate('admin-orders'));
  document.getElementById('cardGoAdminKanban').addEventListener('click', () => navigate('admin-kanban'));
}
