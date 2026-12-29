/**
 * Nota pesanan (Admin): ditampilkan di dialog dan bisa dicetak.
 */
import { formatDateTime } from './dateFormat.js';
import { openModal } from './modal.js';

function createRow(label, value) {
  const row = document.createElement('div');
  row.className = 'receipt-row';
  [label, value].forEach((text) => {
    const cell = document.createElement('span');
    cell.textContent = text; // textContent mencegah isian dibaca sebagai HTML
    row.appendChild(cell);
  });
  return row;
}

export function openReceipt(order) {
  openModal(`
    <div class="receipt">
      <h3 class="receipt-title">Nota Laundry Yuk</h3>
      <div id="receiptRows"></div>
      <button type="button" class="btn-primary" id="printReceiptBtn">Cetak Nota</button>
    </div>
  `);

  document.getElementById('receiptRows').append(
    createRow('Kode Nota', order.id.replace('LDR - ', 'NOTA-')),
    createRow('Kode Pesanan', order.id),
    createRow('Tanggal Cetak', formatDateTime(new Date())),
    createRow('Pemesan', order.customerName),
    createRow('Nomor HP', order.customerPhone),
    createRow('Tanggal Masuk', order.date),
    createRow('Estimasi Selesai', order.estDate),
    ...order.breakdown.map((item) => createRow(`${item.name} (${item.qty})`, item.price)),
    createRow('Total', order.totalFormatted),
    createRow('Pembayaran', order.paymentStatus === 'Lunas' ? 'Lunas' : 'Belum Lunas')
  );
  document.getElementById('printReceiptBtn').addEventListener('click', () => window.print());
}
