/**
 * Validation
 * Satu-satunya tempat aturan username, password, dan data pendaftaran.
 * Setiap fungsi mengembalikan objek { namaKolom: pesanKesalahan }.
 */
const USERNAME_PATTERN = /^[a-z0-9._]{4,20}$/;
const PHONE_PATTERN = /^\+?[0-9]{9,15}$/;
const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_MAX_LENGTH = 128;

const toText = (value) => (typeof value === 'string' ? value : '');

/** Username tidak membedakan huruf besar dan kecil, jadi "Budi" sama dengan "budi". */
const normalizeUsername = (value) => toText(value).trim().toLowerCase();

/** Menyamakan penulisan nomor HP: "+62 812-3456" dan "0812 3456" menjadi "08123456". */
const normalizePhone = (value) => toText(value).replace(/\D/g, '').replace(/^62/, '0');

function validateLogin({ username, password }) {
  const errors = {};
  if (!username) errors.username = 'Username wajib diisi';
  if (!password) errors.password = 'Password wajib diisi';
  return errors;
}

function validateRegistration({ name, phone, username, password }) {
  const errors = {};

  if (!name) errors.name = 'Nama lengkap wajib diisi';
  else if (name.length > 60) errors.name = 'Nama lengkap maksimal 60 karakter';

  if (!phone) errors.phone = 'Nomor WhatsApp / HP wajib diisi';
  else if (!PHONE_PATTERN.test(phone)) errors.phone = 'Nomor HP harus 9-15 digit angka';

  if (!username) errors.username = 'Username wajib diisi';
  else if (!USERNAME_PATTERN.test(username)) {
    errors.username = 'Username harus 4-20 karakter: huruf, angka, titik, atau garis bawah';
  }

  if (!password) errors.password = 'Password wajib diisi';
  else if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Password minimal ${PASSWORD_MIN_LENGTH} karakter`;
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Password maksimal ${PASSWORD_MAX_LENGTH} karakter`;
  }

  return errors;
}

module.exports = { toText, normalizeUsername, normalizePhone, validateLogin, validateRegistration };
