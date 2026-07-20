/**
 * Middleware factory genérico de validación de input basado en Zod.
 *
 * `validate(schema)` devuelve un middleware Express que parsea `req.body`
 * contra el `schema` recibido. Si la validación falla, responde HTTP 400
 * con un JSON estructurado (`{ error, details }`) sin llegar a `next()`. Si
 * pasa, reemplaza `req.body` por el valor parseado (con las coerciones que
 * aplique el schema) y llama a `next()`.
 *
 * @param {import('zod').ZodSchema} schema
 * @returns {import('express').RequestHandler}
 */
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: 'Validación fallida',
        details: result.error.issues,
      });
    }

    req.body = result.data;
    return next();
  };
}
