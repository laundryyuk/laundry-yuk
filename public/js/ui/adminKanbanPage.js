/**
 * Halaman Papan Status / Kanban (Admin).
 */
import { showToast } from './toast.js';

export class AdminKanbanPage {
  constructor({ store, navigate }) {
    this.store = store;
    this.navigate = navigate;

    this.btnKanbanToOrders = document.getElementById('btnKanbanToOrders');
    this.btnKanbanCurrent = document.getElementById('btnKanbanCurrent');
    this.countWaiting = document.getElementById('countWaiting');
    this.countWashing = document.getElementById('countWashing');
    this.countIroning = document.getElementById('countIroning');
    this.countReady = document.getElementById('countReady');
    this.kanbanCardsWaiting = document.getElementById('kanbanCardsWaiting');
    this.kanbanCardsWashing = document.getElementById('kanbanCardsWashing');
    this.kanbanCardsIroning = document.getElementById('kanbanCardsIroning');
    this.kanbanCardsReady = document.getElementById('kanbanCardsReady');

    this.bindEvents();
  }

  bindEvents() {
    this.btnKanbanToOrders.addEventListener('click', () => this.navigate('admin-orders'));
    this.btnKanbanCurrent.addEventListener('click', () => this.navigate('admin-kanban'));
  }

  renderAdminKanbanView() {
    this.kanbanCardsWaiting.innerHTML = '';
    this.kanbanCardsWashing.innerHTML = '';
    this.kanbanCardsIroning.innerHTML = '';
    this.kanbanCardsReady.innerHTML = '';

    const listWaiting = this.store.orders.filter(o => o.stage === 'menunggu');
    const listWashing = this.store.orders.filter(o => o.stage === 'dicuci');
    const listIroning = this.store.orders.filter(o => o.stage === 'disetrika');
    const listReady = this.store.orders.filter(o => o.stage === 'siap');

    this.countWaiting.textContent = listWaiting.length;
    this.countWashing.textContent = listWashing.length;
    this.countIroning.textContent = listIroning.length;
    this.countReady.textContent = listReady.length;

    const createCard = (order, nextStage, nextLabel) => {
      const card = document.createElement('div');
      card.className = 'kanban-card';
      card.innerHTML = `
        <div class="kanban-card-code">${order.id}</div>
        <div class="kanban-card-name">${order.customerName || 'Pelanggan'}</div>
        <div class="kanban-card-service">${order.service}, ${order.weight}</div>
        <button class="btn-kanban-action" type="button">
          ${nextLabel} &rarr;
        </button>
      `;

      card.querySelector('.btn-kanban-action').addEventListener('click', () => {
        this.advanceOrderStage(order.id, nextStage);
      });

      return card;
    };

    if (listWaiting.length === 0) this.kanbanCardsWaiting.innerHTML = '<div class="empty-kanban">Kosong</div>';
    else listWaiting.forEach(o => this.kanbanCardsWaiting.appendChild(createCard(o, 'dicuci', 'Mulai Cuci')));

    if (listWashing.length === 0) this.kanbanCardsWashing.innerHTML = '<div class="empty-kanban">Kosong</div>';
    else listWashing.forEach(o => this.kanbanCardsWashing.appendChild(createCard(o, 'disetrika', 'Selesai Cuci')));

    if (listIroning.length === 0) this.kanbanCardsIroning.innerHTML = '<div class="empty-kanban">Kosong</div>';
    else listIroning.forEach(o => this.kanbanCardsIroning.appendChild(createCard(o, 'siap', 'Selesai Setrika')));

    if (listReady.length === 0) this.kanbanCardsReady.innerHTML = '<div class="empty-kanban">Kosong</div>';
    else listReady.forEach(o => this.kanbanCardsReady.appendChild(createCard(o, 'selesai', 'Selesai / Diambil')));
  }

  async advanceOrderStage(orderId, nextStage) {
    const order = await this.store.updateStage(orderId, nextStage);
    if (!order) {
      showToast('Status gagal diperbarui. Periksa koneksi ke server.', 'error');
      return;
    }

    this.renderAdminKanbanView();
    showToast(`Status ${order.id} dipindahkan ke ${order.statusLabel}!`, 'success');
  }
}
