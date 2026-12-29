/**
 * Halaman Detail Pesanan dan dialog pembayaran.
 */
import { formatDateTime } from './dateFormat.js';
import { showToast } from './toast.js';

export class OrderDetailPage {
  constructor({ store, navigate, getOrdersRoute }) {
    this.store = store;
    this.navigate = navigate;
    this.getOrdersRoute = getOrdersRoute; // halaman daftar pesanan sesuai jenis akun
    this.currentOrder = null;

    this.backToOrdersBtn = document.getElementById('backToOrdersBtn');
    this.detailOrderCode = document.getElementById('detailOrderCode');
    this.detailStatusBadge = document.getElementById('detailStatusBadge');
    this.detailStepper = document.getElementById('detailStepper');
    this.detailBreakdownList = document.getElementById('detailBreakdownList');
    this.detailDate = document.getElementById('detailDate');
    this.detailEstDate = document.getElementById('detailEstDate');
    this.detailPaymentStatus = document.getElementById('detailPaymentStatus');
    this.payNowBtn = document.getElementById('payNowBtn');
    this.paymentModal = document.getElementById('paymentModal');
    this.returnDetailBtn = document.getElementById('returnDetailBtn');
    this.trxId = document.getElementById('trxId');
    this.trxTime = document.getElementById('trxTime');
    this.trxAmount = document.getElementById('trxAmount');

    this.bindEvents();
  }

  bindEvents() {
    this.backToOrdersBtn.addEventListener('click', () => this.navigate(this.getOrdersRoute()));
    this.payNowBtn.addEventListener('click', () => {
      if (this.payNowBtn.disabled) return;
      this.openPaymentModal();
    });
    this.returnDetailBtn.addEventListener('click', () => this.completePayment());
  }

  loadOrderDetail(orderId) {
    this.currentOrder = this.store.find(orderId);
    if (!this.currentOrder) {
      showToast('Pesanan tidak ditemukan.', 'info');
      this.navigate(this.getOrdersRoute());
      return;
    }

    this.detailOrderCode.textContent = `Kode pesanan ${this.currentOrder.id}`;
    this.detailDate.textContent = this.currentOrder.date;
    this.detailEstDate.textContent = this.currentOrder.estDate;
    this.detailPaymentStatus.textContent = this.currentOrder.paymentStatus || '--';

    const isDiproses = this.currentOrder.status === 'diproses' || this.currentOrder.stage === 'dicuci' || this.currentOrder.stage === 'disetrika';
    this.detailStatusBadge.textContent = this.currentOrder.statusLabel;
    this.detailStatusBadge.className = `badge-status-lg ${isDiproses ? 'badge-diproses' : 'badge-selesai'}`;

    // Stepper Timeline: waktu diambil dari riwayat status yang dicatat server
    const timeOf = (stage) => {
      const entry = (this.currentOrder.history || []).find((item) => item.stage === stage);
      return entry ? formatDateTime(entry.at) : '-';
    };
    const currentStage = this.currentOrder.stage || (this.currentOrder.status === 'selesai' ? 'selesai' : 'dicuci');

    let step2Class = 'step-pending';
    let step3Class = 'step-pending';
    let step4Class = 'step-pending';

    if (currentStage === 'dicuci') {
      step2Class = 'step-active';
    } else if (currentStage === 'disetrika') {
      step2Class = 'step-completed';
      step3Class = 'step-active';
    } else if (currentStage === 'siap' || currentStage === 'selesai') {
      step2Class = 'step-completed';
      step3Class = 'step-completed';
      step4Class = currentStage === 'selesai' ? 'step-completed' : 'step-active';
    }

    this.detailStepper.innerHTML = `
      <div class="step-item step-completed">
        <div class="step-marker-container">
          <div class="step-icon-circle icon-checked">
            <svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <div class="step-line ${step2Class !== 'step-pending' ? 'line-active' : 'line-pending'}"></div>
        </div>
        <div class="step-content">
          <h3 class="step-title">Pesanan Diantar dan Diterima</h3>
          <span class="step-desc">${timeOf('menunggu')}</span>
        </div>
      </div>

      <div class="step-item ${step2Class}">
        <div class="step-marker-container">
          <div class="step-icon-circle ${step2Class === 'step-completed' ? 'icon-checked' : (step2Class === 'step-active' ? 'icon-current' : 'icon-idle')}">
            ${step2Class === 'step-completed' ? '<svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : (step2Class === 'step-active' ? '<div class="step-inner-dot"></div>' : '')}
          </div>
          <div class="step-line ${step3Class !== 'step-pending' ? 'line-active' : 'line-pending'}"></div>
        </div>
        <div class="step-content">
          <h3 class="step-title ${step2Class === 'step-active' ? 'text-current' : (step2Class === 'step-pending' ? 'text-muted' : '')}">Sedang di cuci</h3>
          <span class="step-desc">${step2Class === 'step-active' ? `${timeOf('dicuci')} - Sedang Berlangsung` : (step2Class === 'step-completed' ? `Selesai dicuci, ${timeOf('disetrika')}` : 'Menunggu antrean')}</span>
        </div>
      </div>

      <div class="step-item ${step3Class}">
        <div class="step-marker-container">
          <div class="step-icon-circle ${step3Class === 'step-completed' ? 'icon-checked' : (step3Class === 'step-active' ? 'icon-current' : 'icon-idle')}">
            ${step3Class === 'step-completed' ? '<svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : (step3Class === 'step-active' ? '<div class="step-inner-dot"></div>' : '')}
          </div>
          <div class="step-line ${step4Class !== 'step-pending' ? 'line-active' : 'line-pending'}"></div>
        </div>
        <div class="step-content">
          <h3 class="step-title ${step3Class === 'step-active' ? 'text-current' : (step3Class === 'step-pending' ? 'text-muted' : '')}">Di Setrika</h3>
          <span class="step-desc">${step3Class === 'step-active' ? `${timeOf('disetrika')} - Sedang disetrika rapi` : (step3Class === 'step-completed' ? `Selesai disetrika, ${timeOf('siap')}` : 'Menunggu')}</span>
        </div>
      </div>

      <div class="step-item ${step4Class}">
        <div class="step-marker-container">
          <div class="step-icon-circle ${step4Class === 'step-completed' ? 'icon-checked' : (step4Class === 'step-active' ? 'icon-current' : 'icon-idle')}">
            ${step4Class === 'step-completed' ? '<svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : (step4Class === 'step-active' ? '<div class="step-inner-dot"></div>' : '')}
          </div>
        </div>
        <div class="step-content">
          <h3 class="step-title ${step4Class === 'step-active' ? 'text-current' : (step4Class === 'step-pending' ? 'text-muted' : '')}">Siap Diambil</h3>
          <span class="step-desc">${step4Class === 'step-completed' ? `Sudah diambil pelanggan, ${timeOf('selesai')}` : (step4Class === 'step-active' ? `${timeOf('siap')} - Siap diambil di outlet` : `Estimasi ${this.currentOrder.estDate}`)}</span>
        </div>
      </div>
    `;

    // Breakdown list
    this.detailBreakdownList.innerHTML = '';
    const breakdownItems = Array.isArray(this.currentOrder.breakdown) ? this.currentOrder.breakdown : [];
    breakdownItems.forEach(item => {
      const row = document.createElement('div');
      row.className = 'service-item-row';
      row.innerHTML = `
        <div class="service-info-text">
          <span class="service-name">${item.name}</span>
          <span class="service-qty">${item.qty}</span>
        </div>
        <span class="service-subtotal">${item.price}</span>
      `;
      this.detailBreakdownList.appendChild(row);

      const div = document.createElement('div');
      div.className = 'service-divider';
      this.detailBreakdownList.appendChild(div);
    });

    const totalRow = document.createElement('div');
    totalRow.className = 'service-item-row total-row';
    totalRow.innerHTML = `
      <span class="service-total-label">Total</span>
      <span class="service-total-value">${this.currentOrder.totalFormatted}</span>
    `;
    this.detailBreakdownList.appendChild(totalRow);

    // Pay Button State
    if (this.currentOrder.paymentStatus === 'Lunas') {
      this.payNowBtn.textContent = 'Sudah Dibayar';
      this.payNowBtn.classList.add('paid-state');
      this.payNowBtn.disabled = true;
    } else {
      this.payNowBtn.textContent = 'Bayar Sekarang';
      this.payNowBtn.classList.remove('paid-state');
      this.payNowBtn.disabled = false;
    }
  }

  openPaymentModal() {
    if (!this.currentOrder) return;
    this.trxId.textContent = `#TRX-${Math.floor(10000 + Math.random() * 90000)}`;
    this.trxTime.textContent = `${formatDateTime(new Date())} WIB`;
    this.trxAmount.textContent = this.currentOrder.totalFormatted;

    this.paymentModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  async completePayment() {
    this.paymentModal.classList.add('hidden');
    document.body.style.overflow = '';

    if (!this.currentOrder) return;

    if (!(await this.store.markPaid(this.currentOrder.id))) {
      showToast('Pembayaran gagal disimpan. Periksa koneksi ke server.', 'error');
      return;
    }

    this.detailPaymentStatus.textContent = 'Lunas (Bank Mandiri)';
    this.payNowBtn.textContent = 'Sudah Dibayar';
    this.payNowBtn.classList.add('paid-state');
    this.payNowBtn.disabled = true;
    showToast('Pembayaran berhasil dikonfirmasi!', 'success');
  }
}
