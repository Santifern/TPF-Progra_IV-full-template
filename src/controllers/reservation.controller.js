import * as reservationService from '../services/reservation.service.js';
import * as overlapService from '../services/overlap.service.js';

/**
 * Parsea `req`/`res` y delega la lógica de negocio a
 * `reservation.service.js` / `overlap.service.js`. Cero SQL, cero lógica de
 * negocio compleja (routes -> controllers -> services).
 *
 * `create` implementa la feature 7
 * (`reservation_business_rules_and_overlap_validation`): intercepta el POST
 * de reservas, rechaza fechas de fin de semana y horarios solapados con
 * HTTP 409 estructurado, y solo si ambas reglas pasan delega la persistencia
 * a `reservation.service.js#createReservation`.
 */

export async function list(req, res, next) {
  try {
    const reservations = await reservationService.listReservations();
    return res.status(200).json(reservations);
  } catch (err) {
    return next(err);
  }
}

/**
 * Día de la semana según `Date.prototype.getDay()`: 0 = domingo, 6 = sábado.
 *
 * @param {Date} date
 * @returns {boolean}
 */
function isWeekend(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export async function create(req, res, next) {
  try {
    const { lab_id, requester_email, start_time, end_time } = req.body;

    if (isWeekend(new Date(start_time))) {
      return res.status(409).json({
        error: 'No se pueden reservar laboratorios los fines de semana.',
      });
    }

    const overlaps = await overlapService.hasOverlap({
      labId: lab_id,
      startTime: start_time,
      endTime: end_time,
    });

    if (overlaps) {
      return res.status(409).json({
        error: 'El laboratorio ya está ocupado en el horario solicitado.',
      });
    }

    const reservation = await reservationService.createReservation({
      lab_id,
      requester_email,
      start_time,
      end_time,
    });
    return res.status(201).json(reservation);
  } catch (err) {
    return next(err);
  }
}
