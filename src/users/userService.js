/**
 * User Management
 * Mengelola data akun pelanggan (role "user").
 */
const { randomUUID } = require('crypto');
const { normalizePhone } = require('../validation/accountValidation');

function createUserService(accountStorage) {
  function findByUsername(username) {
    return accountStorage.readAll().find((account) => account.username === username) || null;
  }

  /**
   * Menyimpan akun baru. Mengembalikan { user }, atau { conflict: namaKolom }
   * jika username atau nomor HP sudah dipakai akun lain.
   * Pemeriksaan dan penulisan berjalan sinkron, jadi dua pendaftaran
   * bersamaan tidak bisa memakai username yang sama.
   */
  function createUser({ name, phone, username, passwordHash }) {
    const accounts = accountStorage.readAll();
    if (accounts.some((account) => account.username === username)) return { conflict: 'username' };
    if (accounts.some((account) => normalizePhone(account.phone) === normalizePhone(phone))) {
      return { conflict: 'phone' };
    }

    const user = {
      id: randomUUID(),
      username,
      name,
      phone,
      role: 'user',
      passwordHash,
      createdAt: new Date().toISOString()
    };
    accountStorage.writeAll([...accounts, user]);
    return { user };
  }

  return { findByUsername, createUser };
}

module.exports = { createUserService };
