// Protección de rutas del lado del cliente.
// Verifica que exista un token en localStorage antes de permitir el uso de
// vistas administrativas (p. ej. public/admin/admin.html). No valida la
// firma del JWT (el cliente no tiene el secret); esa validación real ocurre
// en el servidor vía auth.middleware.js (feature futura).

export function hasToken() {
  return Boolean(localStorage.getItem('token'));
}

export function requireAuth() {
  if (!hasToken()) {
    window.location.href = '/login.html';
  }
}

requireAuth();
