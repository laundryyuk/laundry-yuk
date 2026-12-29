/**
 * Halaman Riwayat Pesanan (User).
 */
export class CustomerOrdersPage {
  constructor({ store, navigate }) {
    this.store = store;
    this.navigate = navigate;
    this.currentFilter = 'all';

    this.statTotal = document.getElementById('statTotal');
    this.statProcessing = document.getElementById('statProcessing');
    this.statCompleted = document.getElementById('statCompleted');
    this.tabAll = document.getElementById('tabAll');
    this.tabProcessing = document.getElementById('tabProcessing');
    this.tabCompleted = document.getElementById('tabCompleted');
    this.tabPills = document.querySelectorAll('.tab-pill');
    this.ordersListContainer = document.getElementById('ordersListContainer');

    this.bindEvents();
  }

  bindEvents() {
    this.tabPills.forEach(pill => {
      pill.addEventListener('click', () => {
        this.tabPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.currentFilter = pill.dataset.filter;
        this.renderCustomerOrders(this.currentFilter);
      });
    });
  }

  render() {
    this.updateCustomerStats();
    this.renderCustomerOrders(this.currentFilter);
  }

  updateCustomerStats() {
    const total = this.store.orders.length;
    const processing = this.store.orders.filter(o => o.status === 'diproses' || o.stage === 'dicuci' || o.stage === 'disetrika').length;
    const completed = this.store.orders.filter(o => o.status === 'selesai' || o.stage === 'selesai').length;

    this.statTotal.textContent = total;
    this.statProcessing.textContent = processing;
    this.statCompleted.textContent = completed;

    this.tabAll.textContent = `Semua (${total})`;
    this.tabProcessing.textContent = `Diproses (${processing})`;
    this.tabCompleted.textContent = `Selesai (${completed})`;
  }

  renderCustomerOrders(filter = 'all') {
    this.ordersListContainer.innerHTML = '';

    const list = filter === 'all'
      ? this.store.orders
      : this.store.orders.filter(o => {
        if (filter === 'diproses') return o.status === 'diproses' || o.stage === 'dicuci' || o.stage === 'disetrika';
        if (filter === 'selesai') return o.status === 'selesai' || o.stage === 'selesai';
        return true;
      });

    if (list.length === 0) {
      this.ordersListContainer.innerHTML = `
        <div class="empty-orders">
          <p>Belum ada pesanan laundry untuk ditampilkan.</p>
        </div>
      `;
      return;
    }

    list.forEach(order => {
      const isDiproses = order.status === 'diproses' || order.stage === 'dicuci' || order.stage === 'disetrika';
      const badgeClass = isDiproses ? 'badge-diproses' : 'badge-selesai';

      const card = document.createElement('article');
      card.className = 'order-card';
      card.innerHTML = `
        <div class="order-left-group">
          <div class="order-icon-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="2" width="20" height="20" rx="4"></rect>
              <circle cx="12" cy="13" r="5"></circle>
              <line x1="6" y1="6" x2="6.01" y2="6"></line>
              <line x1="9" y1="6" x2="9.01" y2="6"></line>
            </svg>
          </div>
          <div class="order-meta-info">
            <h3 class="order-service-name">${order.service}</h3>
            <span class="order-code">${order.id}</span>
            <button class="btn-detail-link" data-id="${order.id}">
              Lihat Detail &rarr;
            </button>
          </div>
        </div>

        <div class="order-data-columns">
          <div class="data-col">
            <span class="data-label">Tanggal</span>
            <span class="data-value">${order.date}</span>
          </div>
          <div class="data-col">
            <span class="data-label">Berat</span>
            <span class="data-value">${order.weight}</span>
          </div>
          <div class="data-col">
            <span class="data-label">Status</span>
            <span class="badge-status ${badgeClass}">${order.statusLabel}</span>
          </div>
          <div class="data-col col-total">
            <span class="data-label">Total</span>
            <span class="data-value price">${order.totalFormatted}</span>
          </div>
        </div>
      `;

      card.querySelector('.btn-detail-link').addEventListener('click', () => {
        this.navigate('detail', `id=${encodeURIComponent(order.id)}`);
      });

      this.ordersListContainer.appendChild(card);
    });
  }
}
