/**
 * Order Management
 * Aturan pesanan: pembuatan, kepemilikan, riwayat status, dan pembayaran.
 */
const { normalizePhone } = require('../validation/accountValidation');

const FIRST_ORDER_NUMBER = 1001;
const DAY_MS = 24 * 60 * 60 * 1000;

/** State machine: setiap tahap hanya boleh pindah ke tahap berikutnya. */
const STAGES = {
  menunggu: { status: 'menunggu', statusLabel: 'Menunggu', next: 'dicuci' },
  dicuci: { status: 'diproses', statusLabel: 'Diproses', next: 'disetrika' },
  disetrika: { status: 'diproses', statusLabel: 'Diproses', next: 'siap' },
  siap: { status: 'siap', statusLabel: 'Siap Diambil', next: 'selesai' },
  selesai: { status: 'selesai', statusLabel: 'Selesai', next: null }
};

/** Contoh hasil: "29 Des 2026". Selalu memakai waktu WIB. */
const formatDate = (date) =>
  date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

/** Admin melihat semua pesanan. User hanya melihat pesanan dengan nomor HP akunnya. */
function canAccess(user, order) {
  return user.role === 'admin' || normalizePhone(order.customerPhone) === normalizePhone(user.phone);
}

function createOrderService(orderStorage, getNow = () => new Date()) {
  const listFor = (user) => orderStorage.readAll().filter((order) => canAccess(user, order));

  const findFor = (user, id) => listFor(user).find((order) => order.id === id) || null;

  /** Mengubah satu pesanan lalu menyimpannya ke file. */
  function save(updatedOrder) {
    orderStorage.writeAll(orderStorage.readAll().map((order) => (order.id === updatedOrder.id ? updatedOrder : order)));
    return updatedOrder;
  }

  function nextId(orders) {
    const numbers = orders.map((order) => Number(order.id.replace(/\D/g, '')));
    return `LDR - ${Math.max(FIRST_ORDER_NUMBER - 1, ...numbers) + 1}`;
  }

  /** Kode, tanggal, dan status awal ditentukan server. */
  function create(input) {
    const orders = orderStorage.readAll();
    const now = getNow();
    const totalNum = Number(input.totalNum) || 0;
    const { status, statusLabel } = STAGES.menunggu;

    const order = {
      id: nextId(orders),
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      service: input.service,
      date: formatDate(now),
      estDate: formatDate(new Date(now.getTime() + (Number(input.estDays) || 2) * DAY_MS)),
      weight: input.weight || '1 Kg',
      stage: 'menunggu',
      status,
      statusLabel,
      totalFormatted: input.totalFormatted || `Rp ${totalNum.toLocaleString('id-ID')}`,
      totalNum,
      paymentStatus: 'Belum',
      breakdown: input.breakdown || [],
      history: [{ stage: 'menunggu', statusLabel, at: now.toISOString() }],
      createdAt: now.toISOString()
    };
    orderStorage.writeAll([order, ...orders]);
    return order;
  }

  /** Memindahkan pesanan dan mencatat waktunya. Mengembalikan null jika urutan tahap salah. */
  function updateStage(order, stage) {
    if (!stage || STAGES[order.stage].next !== stage) return null;

    const { status, statusLabel } = STAGES[stage];
    const entry = { stage, statusLabel, at: getNow().toISOString() };
    return save({ ...order, stage, status, statusLabel, history: [...order.history, entry] });
  }

  const markPaid = (order) => save({ ...order, paymentStatus: 'Lunas' });

  const removeAll = () => orderStorage.writeAll([]);

  const remove = (id) => orderStorage.writeAll(orderStorage.readAll().filter((order) => order.id !== id));

  return { listFor, findFor, create, updateStage, markPaid, removeAll, remove };
}

module.exports = { createOrderService };
