/**
 * Dialog umum.
 */
const generalModal = document.getElementById('generalModal');
const modalBody = document.getElementById('modalBody');
const modalCloseBtn = document.getElementById('modalCloseBtn');

export function openModal(html) {
  modalBody.innerHTML = html;
  generalModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

export function closeModal() {
  generalModal.classList.add('hidden');
  modalBody.innerHTML = '';
  document.body.style.overflow = '';
}

modalCloseBtn.addEventListener('click', closeModal);
generalModal.addEventListener('click', (event) => {
  if (event.target === generalModal) closeModal();
});
