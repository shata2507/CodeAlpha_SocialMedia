const form = document.getElementById('auth-form');
const alertEl = document.getElementById('alert');
const isRegister = form.dataset.mode === 'register';

function showError(msg) {
  alertEl.innerHTML = `<div class="alert alert-error">${msg}</div>`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertEl.innerHTML = '';
  const data = Object.fromEntries(new FormData(form).entries());
  try {
    const path = isRegister ? '/api/auth/register' : '/api/auth/login';
    const result = await API.post(path, data);
    API.setToken(result.token);
    API.setUser(result.user);
    window.location.href = '/index.html';
  } catch (err) {
    showError(err.message);
  }
});
