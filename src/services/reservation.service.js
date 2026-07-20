import * as reservationModel from '../models/reservation.model.js';

/**
 * Lógica de negocio de reservas. Delega toda la persistencia al model
 * (capa services -> models). Cero acceso directo a `pg`, cero conocimiento
 * de Express (`req`/`res`).
 *
 * La validación de reglas de negocio (fin de semana, solapamiento de
 * horarios) vive en `reservation.controller.js#create` (que orquesta
 * `overlap.service.js` antes de llamar a `createReservation`), siguiendo el
 * criterio de aceptación de la feature 7
 * (`reservation_business_rules_and_overlap_validation`), que exige que sea
 * el controller quien intercepte el POST y ejecute `overlap.service.js`.
 */

export function listReservations() {
  return reservationModel.findAll();
}

/**
 * Persiste una reserva ya validada (fin de semana y solapamiento
 * verificados previamente por el controller). Delega al model.
 *
 * @param {{lab_id: number, requester_email: string, start_time: string|Date, end_time: string|Date}} data
 * @returns {Promise<object>}
 */
export function createReservation(data) {
  return reservationModel.create(data);
}
