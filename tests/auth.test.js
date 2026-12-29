/**
 * Pengujian API: Register, Login, pesanan, penyimpanan data, dan hak akses.
 * Jalankan dengan: npm test
 */
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

const ADMIN = { username: 'admin', password: 'RahasiaAdmin1', name: 'Admin Uji' };
const BUDI = { name: 'Budi', phone: '081234567890', username: 'budi', password: 'rahasia123' };

let folder;
let accountsFile;
let ordersFile;
let server;

function startServer() {
  return new Promise((resolve) => {
    server = createApp({ admin: ADMIN, accountsFile, ordersFile }).listen(0, () => resolve());
  });
}
const stopServer = () => new Promise((resolve) => {
  server.close(resolve);
  server.closeAllConnections();
});

async function call(method, url, body, cookie) {
  const response = await fetch(`http://localhost:${server.address().port}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: body && JSON.stringify(body)
  });
  const setCookie = response.headers.get('set-cookie');
  const text = await response.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* bukan JSON */ }
  return { status: response.status, data, text, cookie: setCookie && setCookie.split(';')[0] };
}
const register = (body) => call('POST', '/api/auth/register', body);
const login = (username, password) => call('POST', '/api/auth/login', { username, password });

beforeEach(async () => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'laundry-'));
  accountsFile = path.join(folder, 'accounts.json');
  ordersFile = path.join(folder, 'orders.json');
  await startServer();
});
afterEach(async () => {
  await stopServer();
  fs.rmSync(folder, { recursive: true });
});

test('register akun baru tersimpan dengan password ter-hash', async () => {
  const result = await register(BUDI);
  assert.equal(result.status, 201);
  assert.equal(result.data.user.role, 'user');
  const file = fs.readFileSync(accountsFile, 'utf8');
  assert.match(file, /"username": "budi"/);
  assert.ok(!file.includes(BUDI.password));
  assert.ok(!result.text.includes('passwordHash'));
});

test('register ditolak jika username sudah terdaftar, termasuk beda huruf besar', async () => {
  await register(BUDI);
  for (const username of ['budi', 'BUDI']) {
    const result = await register({ ...BUDI, username });
    assert.equal(result.status, 409);
    assert.equal(result.data.errors.username, 'Username sudah digunakan');
  }
  assert.equal(JSON.parse(fs.readFileSync(accountsFile)).length, 1);
});

test('dua register bersamaan dengan username sama hanya menghasilkan satu akun', async () => {
  const results = await Promise.all([register(BUDI), register(BUDI)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test('register tidak bisa membuat akun admin', async () => {
  assert.equal((await register({ ...BUDI, username: 'Admin' })).status, 409);
  const result = await register({ ...BUDI, role: 'admin' });
  assert.equal(result.data.user.role, 'user');
});

test('register menolak data yang tidak valid', async () => {
  const { status, data } = await register({ name: '', phone: 'abc', username: 'a b', password: '123' });
  assert.equal(status, 400);
  assert.deepEqual(Object.keys(data.errors), ['name', 'phone', 'username', 'password']);
});

test('login berhasil dengan username dan password benar', async () => {
  await register(BUDI);
  const result = await login('budi', BUDI.password);
  assert.equal(result.status, 200);
  assert.equal(result.data.user.role, 'user');
});

test('login ditolak: username tidak terdaftar', async () => {
  const result = await login('siapa', 'rahasia123');
  assert.equal(result.status, 401);
  assert.deepEqual(result.data.errors, { username: 'Username tidak terdaftar' });
});

test('login ditolak: password salah', async () => {
  await register(BUDI);
  for (const username of ['budi', 'admin']) {
    const result = await login(username, 'salah123');
    assert.equal(result.status, 401);
    assert.deepEqual(result.data.errors, { password: 'Password yang Anda masukkan salah' });
    assert.equal(result.cookie, null);
  }
});

test('login admin memakai akun dari konfigurasi', async () => {
  const result = await login(ADMIN.username, ADMIN.password);
  assert.equal(result.data.user.role, 'admin');
});

test('akun tetap ada setelah server dijalankan ulang', async () => {
  await register(BUDI);
  await stopServer();
  await startServer();
  assert.equal((await login('budi', BUDI.password)).status, 200);
});

test('hak akses API: tamu 401, User 403 untuk fungsi Admin, Admin boleh', async () => {
  await register(BUDI);
  const user = (await login('budi', BUDI.password)).cookie;
  const admin = (await login(ADMIN.username, ADMIN.password)).cookie;
  const order = { customerName: 'Budi', customerPhone: '6281234567890', service: 'Cuci Kering' };

  assert.equal((await call('GET', '/api/orders')).status, 401);
  assert.equal((await call('GET', '/api/orders', null, user)).status, 200);
  assert.equal((await call('POST', '/api/orders', order, user)).status, 403);
  assert.equal((await call('DELETE', '/api/orders', null, user)).status, 403);

  const created = await call('POST', '/api/orders', order, admin);
  assert.equal(created.status, 201);
  const url = `/api/orders/${encodeURIComponent(created.data.data.id)}`;
  assert.equal((await call('PUT', `${url}/stage`, { stage: 'dicuci' }, user)).status, 403);
  assert.equal((await call('DELETE', url, null, user)).status, 403);
  assert.equal((await call('PUT', `${url}/stage`, { stage: 'dicuci' }, admin)).data.data.status, 'diproses');
  assert.equal((await call('PUT', `${url}/payment`, {}, user)).data.data.paymentStatus, 'Lunas');
});

test('logout mengakhiri sesi', async () => {
  const { cookie } = await login(ADMIN.username, ADMIN.password);
  assert.equal((await call('GET', '/api/auth/me', null, cookie)).status, 200);
  await call('POST', '/api/auth/logout', null, cookie);
  assert.equal((await call('GET', '/api/auth/me', null, cookie)).status, 401);
});

test('file rahasia tidak bisa dibuka dari browser', async () => {
  await register(BUDI);
  for (const url of ['/data/accounts.json', '/.env', '/server.js']) {
    assert.match((await call('GET', url)).text, /^<!DOCTYPE html>/);
  }
});

test('User hanya dapat melihat dan membayar pesanan dengan nomor HP akunnya', async () => {
  await register(BUDI);
  await register({ ...BUDI, username: 'siti', phone: '089876543210' });
  const admin = (await login(ADMIN.username, ADMIN.password)).cookie;
  const budi = (await login('budi', BUDI.password)).cookie;
  const siti = (await login('siti', BUDI.password)).cookie;
  const create = async (customerPhone) =>
    (await call('POST', '/api/orders', { customerName: 'X', customerPhone, service: 'Cuci' }, admin)).data.data.id;
  const budiOrder = await create('+62 812-3456-7890');
  const sitiOrder = await create('089876543210');

  const listIds = async (cookie) => (await call('GET', '/api/orders', null, cookie)).data.data.map((o) => o.id);
  assert.deepEqual(await listIds(budi), [budiOrder]);
  assert.deepEqual(await listIds(siti), [sitiOrder]);
  assert.equal((await listIds(admin)).length, 2);
  const url = `/api/orders/${encodeURIComponent(sitiOrder)}`;
  assert.equal((await call('GET', url, null, budi)).status, 404);
  assert.equal((await call('PUT', `${url}/payment`, {}, budi)).status, 404);
});

test('nomor HP yang sudah dipakai akun lain tidak bisa didaftarkan', async () => {
  await register(BUDI);
  const result = await register({ ...BUDI, username: 'lain', phone: '6281234567890' });
  assert.equal(result.status, 409);
  assert.equal(result.data.errors.phone, 'Nomor HP sudah digunakan akun lain');
});

test('pesanan, status, dan riwayatnya tetap ada setelah server dijalankan ulang', async () => {
  let admin = (await login(ADMIN.username, ADMIN.password)).cookie;
  const order = { customerName: 'Budi', customerPhone: '0812', service: 'Cuci' };
  const { id } = (await call('POST', '/api/orders', order, admin)).data.data;
  const url = `/api/orders/${encodeURIComponent(id)}/stage`;
  assert.equal((await call('PUT', url, { stage: 'selesai' }, admin)).status, 409);
  await call('PUT', url, { stage: 'dicuci' }, admin);
  await stopServer();
  await startServer();
  admin = (await login(ADMIN.username, ADMIN.password)).cookie;
  const [saved] = (await call('GET', '/api/orders', null, admin)).data.data;
  assert.equal(saved.id, id);
  assert.deepEqual(saved.history.map((item) => item.stage), ['menunggu', 'dicuci']);
});
