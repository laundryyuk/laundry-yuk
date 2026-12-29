/**
 * Storage
 * Membaca dan menulis satu daftar data (akun atau pesanan) ke file JSON lokal.
 */
const fs = require('fs');
const path = require('path');

function createJsonStorage(filePath) {
  /** Mengembalikan semua data. File yang belum ada dianggap masih kosong. */
  function readAll() {
    if (!fs.existsSync(filePath)) return [];

    const items = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!Array.isArray(items)) {
      throw new Error(`Format file data tidak valid: ${filePath}`);
    }
    return items;
  }

  /** Menulis ke file sementara dulu, supaya data lama tidak rusak jika proses terhenti. */
  function writeAll(items) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tempPath = `${filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(items, null, 2), { mode: 0o600 });
    fs.renameSync(tempPath, filePath);
  }

  return { readAll, writeAll };
}

module.exports = { createJsonStorage };
