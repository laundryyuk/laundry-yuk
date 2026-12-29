/**
 * Halaman Kelola Pesanan (Admin).
 */
import { openReceipt } from './receipt.js';
import { showToast } from './toast.js';

export class AdminOrdersPage {
  constructor({ store, navigate }) {
    this.store = store;
    this.navigate = navigate;

    this.adminCountProcessing = document.getElementById('adminCountProcessing');
    this.adminCountReady = document.getElementById('adminCountReady');
    this.adminCountUnpaid = document.getElementById('adminCountUnpaid');
    this.btnSubnavOrders = document.getElementById('btnSubnavOrders');
    this.btnSubnavKanban = document.getElementById('btnSubnavKanban');
    this.adminNewOrderForm = document.getElementById('adminNewOrderForm');
    this.adminCustomerName = document.getElementById('adminCustomerName');
    this.adminCustomerPhone = document.getElementById('adminCustomerPhone');
    this.adminServiceSelect = document.getElementById('adminServiceSelect');
    this.adminWeightInput = document.getElementById('adminWeightInput');
    this.adminCalcTotal = document.getElementById('adminCalcTotal');
    this.adminOrdersTableBody = document.getElementById('adminOrdersTableBody');

    this.adminSearchInput = document.getElementById('adminSearchInput');

    this.bindEvents();
  }

  bindEvents() {
    this.btnSubnavOrders.addEventListener('click', () => this.navigate('admin-orders'));
    this.btnSubnavKanban.addEventListener('click', () => this.navigate('admin-kanban'));

    this.adminSearchInput.addEventListener('input', () => this.renderAdminOrdersView());

    // Admin Form Price Recalculation
    const updateAdminFormPrice = () => {
      const selectedOpt = this.adminServiceSelect.options[this.adminServiceSelect.selectedIndex];
      const pricePerKg = parseFloat(selectedOpt.dataset.price || '7000');
      const weight = parseFloat(this.adminWeightInput.value || '1');
      const total = Math.max(0, Math.round(weight * pricePerKg));
      this.adminCalcTotal.textContent = `Rp ${total.toLocaleString('id-ID')}`;
    };

    this.adminServiceSelect.addEventListener('change', updateAdminFormPrice);
    this.adminWeightInput.addEventListener('input', updateAdminFormPrice);

    // Admin Form Submit (Pesanan Baru)
    this.adminNewOrderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAdminCreateOrder();
    });
  }

  /** Pesanan yang nama pemesan atau kodenya mengandung kata kunci. */
  getSearchResult() {
    const simplify = (text) => String(text).toLowerCase().replace(/[\s-]/g, '');
    const keyword = simplify(this.adminSearchInput.value);
    return this.store.orders.filter((order) =>
      simplify(order.customerName).includes(keyword) || simplify(order.id).includes(keyword));
  }

  renderAdminOrdersView() {
    const countProcessing = this.store.orders.filter(o => o.stage === 'dicuci' || o.stage === 'disetrika' || o.status === 'diproses').length;
    const countReady = this.store.orders.filter(o => o.stage === 'siap').length;
    const countUnpaid = this.store.orders.filter(o => o.paymentStatus === 'Belum' || o.paymentStatus === '--').length;

    this.adminCountProcessing.textContent = countProcessing;
    this.adminCountReady.textContent = countReady;
    this.adminCountUnpaid.textContent = countUnpaid;

    this.adminOrdersTableBody.innerHTML = '';

    const orders = this.getSearchResult();
    if (orders.length === 0) {
      this.adminOrdersTableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px 16px; color: var(--text-secondary); font-size: 14px;">
            ${this.store.orders.length === 0
              ? 'Belum ada pesanan. Tambahkan pesanan baru melalui formulir di samping.'
              : 'Pesanan tidak ditemukan.'}
          </td>
        </tr>
      `;
      return;
    }

    orders.forEach(order => {
      const tr = document.createElement('tr');
      const isPaid = order.paymentStatus === 'Lunas';

      let badgeClass = 'badge-admin-diproses';
      if (order.status === 'selesai' || order.stage === 'selesai') badgeClass = 'badge-admin-selesai';
      else if (order.stage === 'siap') badgeClass = 'badge-admin-siap';
      else if (order.stage === 'menunggu') badgeClass = 'badge-admin-menunggu';

      tr.innerHTML = `
        <td><strong>${order.id}</strong></td>
        <td>
          <span class="cust-name">${order.customerName || 'Pelanggan'}</span>
          <span class="cust-phone">${order.customerPhone || '-'}</span>
        </td>
        <td>${order.service}, ${order.weight}</td>
        <td><strong>${order.totalFormatted}</strong></td>
        <td><span class="badge-status ${badgeClass}">${order.statusLabel}</span></td>
        <td><span class="${isPaid ? 'status-paid' : 'status-unpaid'}">${isPaid ? 'Lunas' : 'Belum'}</span></td>
        <td>
          ${isPaid
            ? `<button type="button" class="btn-table-action btn-table-paid" disabled title="Pesanan sudah lunas">✓ Lunas</button>`
            : `<button type="button" class="btn-table-action btn-mark-paid" data-id="${order.id}" title="Klik untuk menandai pesanan lunas">Tandai Lunas</button>`
          }
          <button type="button" class="btn-table-action btn-receipt" title="Lihat dan cetak nota">Nota</button>
        </td>
      `;

      tr.querySelector('.btn-receipt').addEventListener('click', () => openReceipt(order));

      if (!isPaid) {
        tr.querySelector('.btn-mark-paid').addEventListener('click', () => {
          this.handleAdminMarkPaid(order.id);
        });
      }

      this.adminOrdersTableBody.appendChild(tr);
    });
  }

  async handleAdminMarkPaid(orderId) {
    const order = await this.store.markPaid(orderId);
    if (!order) {
      showToast('Pembayaran gagal disimpan. Periksa koneksi ke server.', 'error');
      return;
    }

    showToast(`Pesanan ${order.id} berhasil ditandai Lunas!`, 'success');
    this.renderAdminOrdersView();
  }

  async handleAdminCreateOrder() {
    const custName = this.adminCustomerName.value.trim();
    const custPhone = this.adminCustomerPhone.value.trim();
    const serviceOpt = this.adminServiceSelect.options[this.adminServiceSelect.selectedIndex];
    const serviceName = serviceOpt.value;
    const pricePerKg = parseFloat(serviceOpt.dataset.price || '7000');
    const days = parseInt(serviceOpt.dataset.days || '2');
    const weightVal = parseFloat(this.adminWeightInput.value || '1');

    const totalNum = Math.round(weightVal * pricePerKg);
    const totalFormatted = `Rp ${totalNum.toLocaleString('id-ID')}`;

    const savedOrder = await this.store.create({
      customerName: custName,
      customerPhone: custPhone,
      service: serviceName,
      estDays: days,
      weight: `${weightVal} Kg`,
      totalFormatted,
      totalNum,
      breakdown: [
        { name: serviceName, qty: `${weightVal} kg × Rp ${pricePerKg.toLocaleString('id-ID')}`, price: totalFormatted }
      ]
    });
    if (!savedOrder) {
      showToast('Pesanan gagal disimpan. Periksa koneksi ke server.', 'error');
      return;
    }

    showToast(`Pesanan ${savedOrder.id} berhasil dibuat!`, 'success');
    this.adminNewOrderForm.reset();
    this.adminWeightInput.value = '3';
    this.adminCalcTotal.textContent = 'Rp 21.000';
    this.adminSearchInput.value = '';
    this.renderAdminOrdersView();
    openReceipt(savedOrder);
  }
}
