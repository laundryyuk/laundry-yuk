/**
 * Data pesanan yang sedang ditampilkan. Sumber data utama adalah server.
 */
import { request } from './apiClient.js';

const orderPath = (orderId) => `/orders/${encodeURIComponent(orderId)}`;

export class OrderStore {
  constructor() {
    this.orders = [];
    // Versi lama menyimpan semua pesanan di browser. Hapus agar tidak terbaca pengguna lain.
    localStorage.removeItem('laundryOrdersUnified');
  }

  find(orderId) {
    return this.orders.find((order) => order.id === orderId);
  }

  clear() {
    this.orders = [];
  }

  /** Mengambil pesanan terbaru. Mengembalikan true jika berhasil. */
  async sync() {
    const { ok, data } = await request('/orders');
    if (!ok) return false;
    this.orders = data.data;
    return true;
  }

  /** Membuat pesanan. Mengembalikan pesanan tersimpan, atau null jika gagal. */
  async create(newOrder) {
    const { ok, data } = await request('/orders', { method: 'POST', body: newOrder });
    if (!ok) return null;
    this.orders.unshift(data.data);
    return data.data;
  }

  markPaid(orderId) {
    return this.update(`${orderPath(orderId)}/payment`);
  }

  updateStage(orderId, stage) {
    return this.update(`${orderPath(orderId)}/stage`, { stage });
  }

  /** Mengirim perubahan, lalu mengganti data lama dengan jawaban server. */
  async update(path, body) {
    const { ok, data } = await request(path, { method: 'PUT', body });
    if (!ok) return null;
    this.orders = this.orders.map((order) => (order.id === data.data.id ? data.data : order));
    return data.data;
  }
}
