/**
 * Laundry Yuk - Titik masuk server Node.js + Express.
 * Logika aplikasi berada di folder src/, sedangkan tampilan berada di folder public/.
 */
require('dotenv').config();
const os = require('os');
const path = require('path');
const { loadAdminConfig } = require('./src/config/adminConfig');
const { createApp } = require('./src/app');

const PORT = process.env.PORT || 5000;
// Di Vercel serverless, folder aplikasi bersifat read-only sehingga file JSON ditulis ke /tmp.
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'laundry-yuk-data')
  : path.join(__dirname, 'data');

const admin = loadAdminConfig();
const app = createApp({
  admin,
  accountsFile: path.join(DATA_DIR, 'accounts.json'),
  ordersFile: path.join(DATA_DIR, 'orders.json')
});

// Jalankan server hanya saat file ini dieksekusi langsung (npm start / start.bat).
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('====================================================');
    console.log(`Laundry Yuk Server Berjalan di: http://localhost:${PORT}`);
    console.log(`Akun Admin sistem: username "${admin.username}" (diatur di .env)`);
    console.log(`Data akun disimpan di: ${path.join(DATA_DIR, 'accounts.json')}`);
    console.log('====================================================');
  });
}

module.exports = app;
