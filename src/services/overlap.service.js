import * as reservationModel from '../models/reservation.model.js';

/**
 * Lógica de negocio de solapamiento de horarios (feature 7,
 * `reservation_business_rules_and_overlap_validation`). Cero acceso directo
 * a `pg` (regla dura de `docs/architecture.md`: solo `src/models/` importa
 * `pg`): la query matemática de solapamiento
 * (`NewStart < ExistingEnd AND NewEnd > ExistingStart`) vive en
 * `reservation.model.js#findOverlapping()`, y este service solo la invoca y
 * decide qué representa el resultado para el negocio.
 */

/**
 * Determina si existe alguna reserva `confirmed` para el mismo laboratorio
 * que se solape con el rango `[startTime, endTime)` recibido.
 *
 * @param {{labId: number, startTime: string|Date, endTime: string|Date}} params
 * @returns {Promise<boolean>}
 */
export async function hasOverlap({ labId, startTime, endTime }) {
  const conflicts = await reservationModel.findOverlapping({
    lab_id: labId,
    start_time: startTime,
    end_time: endTime,
  });
  return conflicts.length > 0;
}
