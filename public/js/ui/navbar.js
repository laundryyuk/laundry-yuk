/**
 * Navbar dan menu profil. Isi menu mengikuti jenis akun.
 */
import { getHomeRoute, navigate } from '../navigation/router.js';

export class Navbar {
  constructor({ getUser, onLogout }) {
    this.element = document.getElementById('appNavbar');
    this.profileBtn = document.getElementById('profileBtn');
    this.profileDropdown = document.getElementById('profileDropdown');

    this.profileBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      this.profileDropdown.classList.toggle('hidden');
    });
    document.addEventListener('click', (event) => {
      if (!this.profileBtn.contains(event.target)) this.closeMenu();
    });

    this.bindMenu('menuOrdersBtn', () => navigate('orders'));
    this.bindMenu('menuAdminHubBtn', () => navigate('admin'));
    this.bindMenu('menuAdminOrdersBtn', () => navigate('admin-orders'));
    this.bindMenu('menuAdminKanbanBtn', () => navigate('admin-kanban'));
    this.bindMenu('logoutBtn', onLogout);

    document.getElementById('navLogoBtn').addEventListener('click', (event) => {
      event.preventDefault();
      navigate(getHomeRoute(getUser()));
    });
  }

  bindMenu(buttonId, action) {
    document.getElementById(buttonId).addEventListener('click', () => {
      this.closeMenu();
      action();
    });
  }

  closeMenu() {
    this.profileDropdown.classList.add('hidden');
  }

  /** Menampilkan navbar sesuai akun. Tanpa akun, navbar disembunyikan. */
  render(user) {
    this.element.classList.toggle('hidden', !user);
    if (!user) return;

    const isAdmin = user.role === 'admin';
    document.getElementById('userNameDisplay').textContent = user.name;
    document.getElementById('userEmailDisplay').textContent = `@${user.username}`;
    document.getElementById('roleText').textContent = isAdmin ? 'ADMINISTRATOR' : 'PELANGGAN';
    document.getElementById('roleIndicatorBadge').classList.toggle('badge-role-admin', isAdmin);
    document.getElementById('userMenuLinks').classList.toggle('hidden', isAdmin);
    document.getElementById('adminMenuLinks').classList.toggle('hidden', !isAdmin);
  }
}
