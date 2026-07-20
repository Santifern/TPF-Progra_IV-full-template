// Calendario interactivo público de reservas. Inicializa FullCalendar.js
// sobre el contenedor `data-testid="calendar-container"` de index.html,
// muestra los slots ocupados leyendo GET /api/reservations, y abre un modal
// Bootstrap con un formulario de captura al hacer click en un slot vacío.
//
// JS vanilla, sin frameworks ni bundler. Habla con el backend solo vía
// fetch() a /api/reservations (nunca importa nada de src/).
//
// El submit del formulario del modal (`#reservation-form`) hace un
// fetch(POST /api/reservations) con los datos capturados. En éxito cierra
// el modal y refresca el calendario (calendar.refetchEvents()); en error
// (400/409) muestra el mensaje del backend en `#reservation-form-error` sin
// usar alert() nativo (feature 7,
// reservation_business_rules_and_overlap_validation).

const RESERVATIONS_ENDPOINT = '/api/reservations';

/**
 * Mapea una fila de la tabla `reservations` (tal como la devuelve
 * GET /api/reservations) a un evento de FullCalendar.
 *
 * @param {{id: number, lab_id: number|null, requester_email: string, start_time: string, end_time: string, status: string}} reservation
 * @returns {{id: string, title: string, start: string, end: string}}
 */
function reservationToEvent(reservation) {
  const title = reservation.lab_id
    ? `Lab ${reservation.lab_id} — ${reservation.requester_email}`
    : reservation.requester_email;

  return {
    id: String(reservation.id),
    title,
    start: reservation.start_time,
    end: reservation.end_time,
  };
}

/**
 * Pide el listado de reservas al backend y lo devuelve ya mapeado a eventos
 * de FullCalendar. Se usa como función `events` del calendario, por lo que
 * FullCalendar dispara el fetch automáticamente al renderizar/navegar.
 *
 * @returns {Promise<Array<object>>}
 */
async function fetchReservationEvents() {
  const response = await fetch(RESERVATIONS_ENDPOINT);
  if (!response.ok) {
    throw new Error(`Error al obtener reservas: ${response.status}`);
  }
  const reservations = await response.json();
  return reservations.map(reservationToEvent);
}

/**
 * Formatea un Date a un valor compatible con un input `datetime-local`
 * (YYYY-MM-DDTHH:mm).
 *
 * @param {Date} date
 * @returns {string}
 */
function toDatetimeLocalValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Prellena y abre el modal Bootstrap de solicitud de reserva con la fecha/
 * hora del slot clickeado.
 *
 * @param {{start: Date, end: Date}} slot
 */
function openReservationModal(slot) {
  const modalEl = document.getElementById('reservation-modal');
  if (!modalEl || typeof window.bootstrap === 'undefined') return;

  const startInput = document.getElementById('reservation-start');
  const endInput = document.getElementById('reservation-end');
  const errorEl = document.getElementById('reservation-form-error');

  if (startInput) startInput.value = toDatetimeLocalValue(slot.start);
  if (endInput && slot.end) endInput.value = toDatetimeLocalValue(slot.end);
  errorEl?.classList.add('d-none');

  const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
  modal.show();
}

/**
 * Muestra un mensaje de error dentro de `#reservation-form-error` (sin usar
 * `alert()` nativo).
 *
 * @param {string} message
 */
function showReservationFormError(message) {
  const errorEl = document.getElementById('reservation-form-error');
  if (!errorEl) return;
  errorEl.textContent = message;
  errorEl.classList.remove('d-none');
}

/**
 * Envía la solicitud de reserva capturada en el modal a
 * POST /api/reservations. En éxito cierra el modal y refresca el
 * calendario; en error (400/409) muestra el mensaje del backend en
 * `#reservation-form-error`.
 *
 * @param {SubmitEvent} event
 * @param {import('@fullcalendar/core').Calendar} calendar
 */
async function handleReservationFormSubmit(event, calendar) {
  event.preventDefault();

  const errorEl = document.getElementById('reservation-form-error');
  errorEl?.classList.add('d-none');

  const labInput = document.getElementById('reservation-lab');
  const startInput = document.getElementById('reservation-start');
  const endInput = document.getElementById('reservation-end');
  const emailInput = document.getElementById('reservation-email');

  const payload = {
    lab_id: Number(labInput?.value),
    start_time: startInput?.value,
    end_time: endInput?.value,
    requester_email: emailInput?.value,
  };

  try {
    const response = await fetch(RESERVATIONS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const body = await response.json().catch(() => undefined);

    if (!response.ok) {
      showReservationFormError(body?.error ?? 'No se pudo crear la reserva.');
      return;
    }

    const modalEl = document.getElementById('reservation-modal');
    if (modalEl && typeof window.bootstrap !== 'undefined') {
      window.bootstrap.Modal.getOrCreateInstance(modalEl).hide();
    }

    if (calendar && typeof calendar.refetchEvents === 'function') {
      calendar.refetchEvents();
    }
  } catch {
    showReservationFormError('No se pudo conectar con el servidor.');
  }
}

/**
 * Inicializa FullCalendar sobre el contenedor de index.html, en vista
 * semanal/agenda, con fetch automático de reservas y apertura de modal al
 * hacer click en un slot vacío.
 */
function initCalendar() {
  const container = document.querySelector('[data-testid="calendar-container"]');
  if (!container || typeof window.FullCalendar === 'undefined') return;

  const calendar = new window.FullCalendar.Calendar(container, {
    initialView: 'timeGridWeek',
    selectable: true,
    events: fetchReservationEvents,
    dateClick: (info) => {
      openReservationModal({ start: info.date, end: null });
    },
    select: (info) => {
      openReservationModal({ start: info.start, end: info.end });
    },
  });

  calendar.render();

  const form = document.getElementById('reservation-form');
  form?.addEventListener('submit', (event) => handleReservationFormSubmit(event, calendar));
}

document.addEventListener('DOMContentLoaded', initCalendar);

export {
  reservationToEvent,
  fetchReservationEvents,
  toDatetimeLocalValue,
  initCalendar,
  handleReservationFormSubmit,
};
