/**
 * Halaman Register. Akun yang dibuat selalu ber-role User.
 */
import { register } from '../services/authService.js';
import { clearErrorOnInput, clearFieldErrors, handleSubmit, setupPasswordToggle, showFieldErrors } from './formHelpers.js';
import { showToast } from './toast.js';

export class RegisterPage {
  constructor({ onRegisterSuccess }) {
    this.onRegisterSuccess = onRegisterSuccess;
    this.form = document.getElementById('registerForm');

    clearErrorOnInput(this.form);
    setupPasswordToggle(this.form);
    handleSubmit(this.form, () => this.submitRegister());
  }

  show() {
    clearFieldErrors(this.form);
    this.form.elements.name.focus();
  }

  async submitRegister() {
    const result = await register(Object.fromEntries(new FormData(this.form)));

    if (!result.success) {
      showFieldErrors(this.form, result.errors);
      showToast(result.message, 'error');
      return;
    }

    this.form.reset();
    showToast('Pendaftaran berhasil! Silakan login.', 'success');
    this.onRegisterSuccess(result.user);
  }
}
