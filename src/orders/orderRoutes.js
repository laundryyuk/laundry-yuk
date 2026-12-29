/**
 * Endpoint /api/orders. Aturan pesanan berada di orderService.js.
 */
const express = require('express');

function createOrderRoutes({ orderService, requireAdmin }) {
  const router = express.Router();

  /** Mengambil pesanan dari alamat. Pesanan milik orang lain dianggap tidak ada. */
  function loadOrder(req, res, next) {
    req.order = orderService.findFor(req.user, req.params.id);
    if (!req.order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    next();
  }

  // Daftar pesanan
  router.get('/', (req, res) => {
    const orders = orderService.listFor(req.user);
    res.json({ success: true, count: orders.length, data: orders });
  });

  // Satu pesanan
  router.get('/:id', loadOrder, (req, res) => {
    res.json({ success: true, data: req.order });
  });

  // Pesanan baru (Admin)
  router.post('/', requireAdmin, (req, res) => {
    const { customerName, customerPhone, service } = req.body;
    if (!customerName || !customerPhone || !service) {
      return res.status(400).json({ success: false, message: 'Data pesanan tidak lengkap.' });
    }
    const order = orderService.create(req.body);
    res.status(201).json({ success: true, message: 'Pesanan berhasil disimpan.', data: order });
  });

  // Pindah tahap pada Papan Status (Admin)
  router.put('/:id/stage', requireAdmin, loadOrder, (req, res) => {
    const order = orderService.updateStage(req.order, req.body.stage);
    if (!order) {
      return res.status(409).json({ success: false, message: 'Tahap pesanan tidak sesuai urutan.' });
    }
    res.json({ success: true, message: `Status pesanan ${order.id} berhasil diperbarui ke ${order.statusLabel}.`, data: order });
  });

  // Pembayaran (Admin atau pemilik pesanan)
  router.put('/:id/payment', loadOrder, (req, res) => {
    const order = orderService.markPaid(req.order);
    res.json({ success: true, message: `Pembayaran pesanan ${order.id} berhasil diperbarui.`, data: order });
  });

  // Hapus semua pesanan (Admin)
  router.delete('/', requireAdmin, (req, res) => {
    orderService.removeAll();
    res.json({ success: true, message: 'Semua pesanan berhasil dikosongkan.' });
  });

  // Hapus satu pesanan (Admin)
  router.delete('/:id', requireAdmin, loadOrder, (req, res) => {
    orderService.remove(req.order.id);
    res.json({ success: true, message: `Pesanan ${req.order.id} berhasil dihapus.` });
  });

  return router;
}

module.exports = { createOrderRoutes };
