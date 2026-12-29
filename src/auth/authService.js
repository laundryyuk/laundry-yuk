/**
 * Authentication
 * Logika login dan register. Tidak bergantung pada Express maupun tampilan.
 */
const { toText, normalizeUsername, validateLogin, validateRegistration } = require('../validation/accountValidation');
const { hashPassword, verifyPassword } = require('./passwordHasher');

const CONFLICT_MESSAGES = {
  username: 'Username sudah digunakan',
  phone: 'Nomor HP sudah digunakan akun lain'
};

const fail = (status, errors) => ({ success: false, status, errors });
const hasErrors = (errors) => Object.keys(errors).length > 0;

/** Data akun yang aman dikirim ke browser (tanpa hash password). */
const toPublicAccount = ({ username, name, phone, role }) => ({ username, name, phone, role });

function createAuthService({ userService, admin }) {
  const adminAccount = hashPassword(admin.password).then((passwordHash) => ({
    username: admin.username,
    name: admin.name,
    phone: '-',
    role: 'admin',
    passwordHash
  }));

  async function findAccount(username) {
    return username === admin.username ? adminAccount : userService.findByUsername(username);
  }

  /** Login hanya berhasil jika akun ditemukan DAN password cocok. */
  async function login(input) {
    const username = normalizeUsername(input.username);
    const password = toText(input.password);

    const errors = validateLogin({ username, password });
    if (hasErrors(errors)) return fail(400, errors);

    const account = await findAccount(username);
    if (!account) return fail(401, { username: 'Username tidak terdaftar' });

    if (!(await verifyPassword(password, account.passwordHash))) {
      return fail(401, { password: 'Password yang Anda masukkan salah' });
    }

    return { success: true, user: toPublicAccount(account) };
  }

  /** Register selalu membuat akun ber-role "user". Role dari input diabaikan. */
  async function register(input) {
    const data = {
      name: toText(input.name).trim(),
      phone: toText(input.phone).replace(/[\s-]/g, ''),
      username: normalizeUsername(input.username),
      password: toText(input.password)
    };

    const errors = validateRegistration(data);
    if (hasErrors(errors)) return fail(400, errors);

    if (data.username === admin.username) {
      return fail(409, { username: 'Username ini khusus akun sistem dan tidak dapat didaftarkan' });
    }

    const passwordHash = await hashPassword(data.password);
    const { user, conflict } = userService.createUser({ ...data, passwordHash });
    if (conflict) return fail(409, { [conflict]: CONFLICT_MESSAGES[conflict] });

    return { success: true, user: toPublicAccount(user) };
  }

  return { login, register };
}

module.exports = { createAuthService };
