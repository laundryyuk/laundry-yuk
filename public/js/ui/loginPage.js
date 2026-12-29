/**
 * Halaman Login.
 */
import { login } from '../services/authService.js';
import { clearErrorOnInput, clearFieldErrors, handleSubmit, setupPasswordToggle, showFieldErrors } from './formHelpers.js';
import { closeModal, openModal } from './modal.js';
import { showToast } from './toast.js';

export class LoginPage {
  constructor({ onLoginSuccess }) {
    this.onLoginSuccess = onLoginSuccess;
    this.form = document.getElementById('loginForm');
    this.usernameInput = this.form.elements.username;
    this.passwordInput = this.form.elements.password;

    clearErrorOnInput(this.form);
    setupPasswordToggle(this.form);
    handleSubmit(this.form, () => this.submitLogin());
    this.usernameInput.addEventListener('keydown', (event) => this.moveToPassword(event));
    document.getElementById('forgotPasswordBtn').addEventListener('click', (event) => {
      event.preventDefault();
      this.openForgotPasswordDialog();
    });
  }

  show() {
    clearFieldErrors(this.form);
    (this.usernameInput.value ? this.passwordInput : this.usernameInput).focus();
  }

  /** Dipakai setelah Register berhasil, supaya pengguna tinggal mengisi password. */
  fillUsername(username) {
    this.form.reset();
    this.usernameInput.value = username;
  }

  /** Enter di kolom username hanya memindahkan fokus, tidak mengirim form. */
  moveToPassword(event) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    this.passwordInput.focus();
  }

  /** Enter di kolom password memicu submit form dan masuk ke sini. */
  async submitLogin() {
    const result = await login(this.usernameInput.value, this.passwordInput.value);

    if (!result.success) {
      showFieldErrors(this.form, result.errors);
      showToast(result.message, 'error');
      return;
    }

    this.form.reset();
    this.onLoginSuccess(result.user);
  }

  openForgotPasswordDialog() {
    openModal(`
      <h3 style="font-size: 20px; font-weight: 700; color: #0056C6; margin-bottom: 8px;">Lupa Kata Sandi?</h3>
      <p style="font-size: 14px; color: #64748B; margin-bottom: 20px;">Masukkan nomor WhatsApp / HP Anda untuk mereset kata sandi.</p>
      <form id="forgotForm" style="display: flex; flex-direction: column; gap: 14px;">
        <input type="tel" class="form-input" placeholder="Nomor WhatsApp / HP Terdaftar" required>
        <button type="submit" class="btn-primary" style="margin-top: 6px;">Kirim Petunjuk Reset via WhatsApp</button>
      </form>
    `);
    document.getElementById('forgotForm').addEventListener('submit', (event) => {
      event.preventDefault();
      closeModal();
      showToast('Instruksi reset kata sandi telah dikirim ke nomor WhatsApp / HP Anda!', 'success');
    });
  }
}
