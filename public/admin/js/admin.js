// Lógica del dashboard de administración: listado y alta de laboratorios.
// JS vanilla, sin frameworks ni bundler. Habla con el backend solo vía
// fetch() a /api/labs (nunca importa nada de src/).

const LABS_ENDPOINT = '/api/labs';

/**
 * Construye el HTML de una fila <tr> para un laboratorio usando template
 * literals de Vanilla JS.
 *
 * @param {{id: number, name: string, block: string, capacity: number}} lab
 * @returns {string}
 */
function labRowTemplate(lab) {
  return `
    <tr data-testid="lab-row" data-lab-id="${lab.id}">
      <td>${lab.id}</td>
      <td>${lab.name}</td>
      <td>${lab.block}</td>
      <td>${lab.capacity}</td>
    </tr>
  `;
}

/**
 * Pide la lista de laboratorios al backend y la inyecta dinámicamente en el
 * <tbody id="labs-table-body"> del DOM.
 */
async function loadLabs() {
  const tbody = document.getElementById('labs-table-body');
  if (!tbody) return;

  try {
    const response = await fetch(LABS_ENDPOINT);
    if (!response.ok) {
      throw new Error(`Error al obtener laboratorios: ${response.status}`);
    }
    const labs = await response.json();
    tbody.innerHTML = labs.map(labRowTemplate).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-danger">No se pudieron cargar los laboratorios.</td></tr>`;
  }
}

/**
 * Envía el formulario de alta de laboratorio vía POST /api/labs y refresca
 * el listado si la creación fue exitosa.
 *
 * @param {SubmitEvent} event
 */
async function handleLabFormSubmit(event) {
  event.preventDefault();

  const form = event.target;
  const errorEl = document.getElementById('lab-form-error');
  errorEl?.classList.add('d-none');

  const payload = {
    name: form.name.value,
    block: form.block.value,
    capacity: Number(form.capacity.value),
  };

  try {
    const response = await fetch(LABS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Error al crear laboratorio: ${response.status}`);
    }

    form.reset();
    await loadLabs();
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err.message;
      errorEl.classList.remove('d-none');
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadLabs();

  const form = document.getElementById('lab-form');
  form?.addEventListener('submit', handleLabFormSubmit);
});

export { labRowTemplate, loadLabs, handleLabFormSubmit };
