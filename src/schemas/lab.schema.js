import { z } from 'zod';

/**
 * Schema Zod para validar el body de creación/actualización de un
 * laboratorio. Exige `name` y `block` como strings no vacíos, y `capacity`
 * como un entero positivo.
 */
export const labSchema = z.object({
  name: z.string().trim().min(1, 'name es requerido'),
  block: z.string().trim().min(1, 'block es requerido'),
  capacity: z
    .number()
    .int('capacity debe ser un número entero')
    .positive('capacity debe ser positivo'),
});
