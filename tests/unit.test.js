/**
 * Pengujian unit: setiap fungsi diuji terpisah, tanpa server.
 * Jalankan dengan: npm test
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { normalizeUsername, normalizePhone, validateLogin, validateRegistration } = require('../src/validation/accountValidation');
const { hashPassword, verifyPassword } = require('../src/auth/passwordHasher');
const { createJsonStorage } = require('../src/storage/jsonStorage');
const { createSessionStore } = require('../src/auth/sessionStore');
const { createOrderService } = require('../src/orders/orderService');
const { loadAdminConfig } = require('../src/config/adminConfig');

const VALID = { name: 'Budi', phone: '081234567890', username: 'budi', password: '123456' };

test('UT-01 normalizeUsername menghapus spasi dan mengecilkan huruf', () => {
  assert.equal(normalizeUsername('  BuDi '), 'budi');
});

test('UT-02 validateLogin menandai kolom kosong', () => {
  assert.deepEqual(Object.keys(validateLogin({ username: '', password: '' })), ['username', 'password']);
  assert.deepEqual(validateLogin({ username: 'budi', password: 'x' }), {});
});

test('UT-03 validateRegistration: batas panjang username 4-20', () => {
  const isValid = (length) => !validateRegistration({ ...VALID, username: 'a'.repeat(length) }).username;
  assert.deepEqual([3, 4, 20, 21].map(isValid), [false, true, true, false]);
});

test('UT-04 validateRegistration: batas panjang password 6-128', () => {
  const isValid = (length) => !validateRegistration({ ...VALID, password: 'a'.repeat(length) }).password;
  assert.deepEqual([5, 6, 128, 129].map(isValid), [false, true, true, false]);
});

test('UT-05 validateRegistration: nomor HP 9-15 digit angka', () => {
  const isValid = (phone) => !validateRegistration({ ...VALID, phone }).phone;
  assert.deepEqual(['12345678', '123456789', '1'.repeat(15), '1'.repeat(16), '0812abc3456'].map(isValid),
    [false, true, true, false, false]);
});

test('UT-06 hashPassword menghasilkan hash acak yang bisa diverifikasi', async () => {
  const [first, second] = await Promise.all([hashPassword('rahasia'), hashPassword('rahasia')]);
  assert.notEqual(first, second);
  assert.ok(!first.includes('rahasia'));
  assert.equal(await verifyPassword('rahasia', first), true);
  assert.equal(await verifyPassword('salah', first), false);
});

test('UT-07 jsonStorage menyimpan dan membaca kembali data', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'laundry-unit-'));
  const storage = createJsonStorage(path.join(folder, 'data', 'accounts.json'));
  assert.deepEqual(storage.readAll(), []);
  storage.writeAll([{ username: 'budi' }]);
  assert.deepEqual(storage.readAll(), [{ username: 'budi' }]);
  fs.rmSync(folder, { recursive: true });
});

test('UT-08 sessionStore: token sah dikenali, token salah dan terhapus ditolak', () => {
  const sessions = createSessionStore();
  const token = sessions.create({ username: 'budi' });
  assert.equal(sessions.getUser(token).username, 'budi');
  assert.equal(sessions.getUser('palsu'), null);
  sessions.remove(token);
  assert.equal(sessions.getUser(token), null);
});

test('UT-09 loadAdminConfig menolak konfigurasi admin yang kosong', () => {
  assert.throws(() => loadAdminConfig({}), /ADMIN_USERNAME/);
  assert.equal(loadAdminConfig({ ADMIN_USERNAME: 'Admin', ADMIN_PASSWORD: 'x' }).username, 'admin');
});

test('UT-10 checkAccess mengatur halaman sesuai jenis akun', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../public/js/navigation/router.js'));
  const { checkAccess } = await import(`data:text/javascript;base64,${source.toString('base64')}`);
  assert.equal(checkAccess('orders', null).redirect, 'login');
  assert.deepEqual(checkAccess('admin', { role: 'user' }), { redirect: 'orders', denied: true });
  assert.equal(checkAccess('admin', { role: 'admin' }).redirect, null);
  assert.equal(checkAccess('login', { role: 'admin' }).redirect, 'admin');
});

/** orderService dengan penyimpanan di memori dan jam yang bisa diatur. */
function createTestOrders(startTime) {
  let items = [];
  const clock = { now: new Date(startTime) };
  const storage = { readAll: () => items, writeAll: (value) => { items = value; } };
  return { clock, service: createOrderService(storage, () => clock.now) };
}
const ORDER = { customerName: 'Budi', customerPhone: '0812-3456-7890', service: 'Cuci Kering', estDays: 2 };

test('UT-11 normalizePhone menyamakan penulisan nomor HP', () => {
  assert.deepEqual(['0812-3456 7890', '6281234567890', '+62 812 3456 7890'].map(normalizePhone),
    ['081234567890', '081234567890', '081234567890']);
});

test('UT-12 pesanan memakai tanggal WIB saat dibuat dan estimasi yang benar', () => {
  const { service } = createTestOrders('2026-12-30T18:00:00Z'); // 31 Des 2026, 01.00 WIB
  const order = service.create(ORDER);
  assert.equal(order.date, '31 Des 2026');
  assert.equal(order.estDate, '2 Jan 2027');
});

test('UT-13 kode pesanan tidak berulang setelah pesanan dihapus', () => {
  const { service } = createTestOrders('2026-12-29T05:00:00Z');
  const ids = [service.create(ORDER).id, service.create(ORDER).id];
  service.remove(ids[0]);
  assert.deepEqual([...ids, service.create(ORDER).id], ['LDR - 1001', 'LDR - 1002', 'LDR - 1003']);
});

test('UT-14 tahap pesanan harus berurutan dan waktunya dicatat', () => {
  const { service, clock } = createTestOrders('2026-12-29T05:00:00Z');
  const order = service.create(ORDER);
  assert.equal(service.updateStage(order, 'siap'), null);
  assert.equal(service.updateStage(order, 'ngawur'), null);
  clock.now = new Date('2026-12-29T07:15:00Z');
  const updated = service.updateStage(order, 'dicuci');
  assert.deepEqual(updated.history.map((item) => [item.stage, item.at]),
    [['menunggu', '2026-12-29T05:00:00.000Z'], ['dicuci', '2026-12-29T07:15:00.000Z']]);
});
