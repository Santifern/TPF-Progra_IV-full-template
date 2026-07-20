import { z } from 'zod';

/**
 * Schema Zod para validar el body de creación de una reserva. Exige
 * `lab_id`, `requester_email`, `start_time` y `end_time`. La validación de
 * reglas de negocio (fin de semana, solapamiento) NO vive aquí: solo
 * validación estructural de input (mismo criterio que `lab.schema.js`).
 */
export const reservationSchema = z.object({
  lab_id: z
    .number()
    .int('lab_id debe ser un número entero')
    .positive('lab_id debe ser positivo'),
  requester_email: z
    .string()
    .trim()
    .min(1, 'requester_email es requerido')
    .email('requester_email debe ser un email válido'),
  start_time: z.coerce.date({ error: 'start_time debe ser una fecha válida' }),
  end_time: z.coerce.date({ error: 'end_time debe ser una fecha válida' }),
});
