/**
 * Laundry Yuk - Titik masuk frontend.
 * Menghubungkan navigasi, data, dan halaman.
 */
import { onSessionExpired } from './services/apiClient.js';
import { clearCurrentUser, getCurrentUser, logout, restoreSession } from './services/authService.js';
import { OrderStore } from './services/orderStore.js';
import { checkAccess, getHomeRoute, navigate, readCurrentRoute } from './navigation/router.js';
import { AdminKanbanPage } from './ui/adminKanbanPage.js';
import { AdminOrdersPage } from './ui/adminOrdersPage.js';
import { CustomerOrdersPage } from './ui/customerOrdersPage.js';
import { LoginPage } from './ui/loginPage.js';
import { Navbar } from './ui/navbar.js';
import { OrderDetailPage } from './ui/orderDetailPage.js';
import { RegisterPage } from './ui/registerPage.js';
import { setupAdminHubPage } from './ui/adminHubPage.js';
import { showToast } from './ui/toast.js';

const SYNC_INTERVAL_MS = 10000;

const store = new OrderStore();
const getOrdersRoute = () => (getCurrentUser().role === 'admin' ? 'admin-orders' : 'orders');

const navbar = new Navbar({ getUser: getCurrentUser, onLogout: handleLogout });
const loginPage = new LoginPage({ onLoginSuccess: handleLoginSuccess });
const registerPage = new RegisterPage({ onRegisterSuccess: handleRegisterSuccess });
const customerOrdersPage = new CustomerOrdersPage({ store, navigate });
const orderDetailPage = new OrderDetailPage({ store, navigate, getOrdersRoute });
const adminOrdersPage = new AdminOrdersPage({ store, navigate });
const adminKanbanPage = new AdminKanbanPage({ store, navigate });
setupAdminHubPage({ navigate });

/** Daftar halaman: elemen yang ditampilkan dan fungsi untuk mengisinya. */
const PAGES = {
  login: { viewId: 'viewLogin', show: () => loginPage.show() },
  register: { viewId: 'viewLogin', show: () => registerPage.show() },
  orders: { viewId: 'viewOrders', show: () => customerOrdersPage.render() },
  detail: { viewId: 'viewDetail', show: (params) => orderDetailPage.loadOrderDetail(params.get('id')) },
  admin: { viewId: 'viewAdminHub', show: () => {} },
  'admin-orders': { viewId: 'viewAdminOrders', show: () => adminOrdersPage.renderAdminOrdersView() },
  'admin-kanban': { viewId: 'viewAdminKanban', show: () => adminKanbanPage.renderAdminKanbanView() }
};

/** Memeriksa hak akses, lalu menampilkan halaman yang sesuai. */
function renderRoute() {
  const { route, params } = readCurrentRoute();
  const user = getCurrentUser();
  const { redirect, denied } = checkAccess(route, user);

  if (denied) showToast('Akses ditolak: Halaman tersebut khusus Admin.', 'error');
  if (redirect) {
    navigate(redirect);
    return;
  }

  navbar.render(user);
  document.querySelectorAll('.app-view').forEach((view) => view.classList.remove('active'));
  document.getElementById('loginCard').classList.toggle('hidden', route !== 'login');
  document.getElementById('registerCard').classList.toggle('hidden', route !== 'register');

  const page = PAGES[route];
  document.getElementById(page.viewId).classList.add('active');
  page.show(params);
  if (user) window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Mengambil data terbaru, lalu memperbarui daftar pesanan yang sedang terbuka. */
async function syncOrders() {
  if (!getCurrentUser() || !(await store.sync()) || !getCurrentUser()) return;

  const { route, params } = readCurrentRoute();
  if (['orders', 'admin-orders', 'admin-kanban'].includes(route)) PAGES[route].show(params);
}

async function handleLoginSuccess(user) {
  const accountType = user.role === 'admin' ? 'Administrator' : 'Pelanggan';
  showToast(`Login berhasil sebagai ${accountType}!`, 'success');
  await store.sync(); // pesanan sudah siap sebelum halaman tampil
  navigate(getHomeRoute(user));
}

function handleRegisterSuccess(user) {
  loginPage.fillUsername(user.username);
  navigate('login');
}

async function handleLogout() {
  if (!(await logout())) {
    showToast('Gagal keluar: server tidak dapat dihubungi.', 'error');
    return;
  }
  store.clear();
  showToast('Anda telah keluar akun.', 'success');
  navigate('login');
}

onSessionExpired(() => {
  if (!getCurrentUser()) return;
  clearCurrentUser();
  store.clear();
  showToast('Sesi berakhir. Silakan login kembali.', 'error');
  navigate('login');
});

async function startApp() {
  document.getElementById('registerBtn').addEventListener('click', () => navigate('register'));
  document.getElementById('backToLoginBtn').addEventListener('click', () => navigate('login'));
  window.addEventListener('hashchange', renderRoute);

  await restoreSession();
  if (getCurrentUser()) await store.sync();
  renderRoute();
  setInterval(syncOrders, SYNC_INTERVAL_MS);
}

startApp();
