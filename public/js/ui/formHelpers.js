/**
 * Fungsi bersama untuk form Login dan Register.
 * Setiap input bernama "x" punya tempat pesan [data-error-for="x"].
 */
const getErrorElement = (form, name) => form.querySelector(`[data-error-for="${name}"]`);

function setFieldError(form, name, message) {
  form.elements[name].classList.toggle('input-error', Boolean(message));
  getErrorElement(form, name).textContent = message;
}

const getFieldNames = (form) =>
  [...form.querySelectorAll('[data-error-for]')].map((element) => element.dataset.errorFor);

export function clearFieldErrors(form) {
  getFieldNames(form).forEach((name) => setFieldError(form, name, ''));
}

/** Menampilkan pesan di kolom yang salah, lalu memindahkan fokus ke kolom pertama yang salah. */
export function showFieldErrors(form, errors) {
  const invalidNames = getFieldNames(form).filter((name) => errors[name]);
  invalidNames.forEach((name) => setFieldError(form, name, errors[name]));
  if (invalidNames.length === 0) return;

  const firstInvalidInput = form.elements[invalidNames[0]];
  firstInvalidInput.focus();
  firstInvalidInput.select(); // isian lama langsung tertimpa saat pengguna mengetik ulang
}

/** Pesan kesalahan hilang saat pengguna mulai memperbaiki isian. */
export function clearErrorOnInput(form) {
  form.addEventListener('input', (event) => {
    if (getErrorElement(form, event.target.name)) setFieldError(form, event.target.name, '');
  });
}

/** Mengaktifkan tombol mata untuk menampilkan atau menyembunyikan password. */
export function setupPasswordToggle(form) {
  const button = form.querySelector('.password-toggle-btn');
  button.addEventListener('click', () => {
    const input = form.elements.password;
    const willShow = input.type === 'password';
    input.type = willShow ? 'text' : 'password';
    button.querySelector('.eye-off-icon').classList.toggle('hidden', willShow);
    button.querySelector('.eye-on-icon').classList.toggle('hidden', !willShow);
    input.focus();
  });
}

/**
 * Menjalankan proses submit tanpa refresh halaman.
 * Selama proses berjalan, submit berikutnya diabaikan.
 */
export function handleSubmit(form, task) {
  const button = form.querySelector('button[type="submit"]');
  const buttonText = button.querySelector('.btn-text');
  const spinner = button.querySelector('.btn-spinner');
  const defaultText = buttonText.textContent;

  const setLoading = (isLoading) => {
    button.disabled = isLoading;
    buttonText.textContent = isLoading ? 'Memproses...' : defaultText;
    spinner.classList.toggle('hidden', !isLoading);
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;

    clearFieldErrors(form);
    setLoading(true);
    try {
      await task();
    } finally {
      setLoading(false);
    }
  });
}
