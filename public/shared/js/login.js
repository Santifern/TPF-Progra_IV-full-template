// Lógica del formulario de login (public/login.html).
// Envía credenciales a POST /api/auth/login, guarda el token en localStorage
// y redirige al panel de administración si la autenticación es exitosa.

const form = document.getElementById('login-form');
const errorBox = document.getElementById('login-error');

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove('d-none');
}

function hideError() {
  errorBox.classList.add('d-none');
  errorBox.textContent = '';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideError();

  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      showError(data.error || 'No se pudo iniciar sesión.');
      return;
    }

    localStorage.setItem('token', data.token);
    window.location.href = '/admin/admin.html';
  } catch (err) {
    showError('Error de conexión con el servidor.');
  }
});
