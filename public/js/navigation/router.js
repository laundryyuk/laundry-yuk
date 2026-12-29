/**
 * Navigation
 * Menentukan halaman yang boleh dibuka berdasarkan jenis akun.
 */
const GUEST_ROUTES = ['login', 'register'];
const ADMIN_ROUTES = ['admin', 'admin-orders', 'admin-kanban'];
const SHARED_ROUTES = ['orders', 'detail'];

export const getHomeRoute = (user) => (user.role === 'admin' ? 'admin' : 'orders');

export function navigate(route, params = '') {
  window.location.hash = params ? `${route}?${params}` : route;
}

export function readCurrentRoute() {
  const [route, queryString] = window.location.hash.replace('#', '').split('?');
  return { route: route || 'login', params: new URLSearchParams(queryString || '') };
}

/**
 * Memeriksa hak akses. Mengembalikan { redirect, denied }:
 * redirect = tujuan pengganti (null jika halaman boleh dibuka),
 * denied   = true jika User mencoba membuka halaman Admin.
 */
export function checkAccess(route, user) {
  if (!user) {
    return { redirect: GUEST_ROUTES.includes(route) ? null : 'login', denied: false };
  }
  if (ADMIN_ROUTES.includes(route)) {
    const denied = user.role !== 'admin';
    return { redirect: denied ? getHomeRoute(user) : null, denied };
  }
  return { redirect: SHARED_ROUTES.includes(route) ? null : getHomeRoute(user), denied: false };
}
