import jwt from 'jsonwebtoken';
import { JWT_SECRET, ADMIN_PASSWORD } from '../config/environment.js';

const UCA_EMAIL_SUFFIX = '@uca.edu.py';

/**
 * POST /api/auth/login
 *
 * Valida que el email termine en @uca.edu.py y que el password coincida con
 * la password de prueba fija (ADMIN_PASSWORD, ver .env). No hay tabla de
 * usuarios todavía: esa es una feature futura.
 *
 * Si las credenciales son válidas, firma un JWT con JWT_SECRET y lo devuelve
 * en el body de la respuesta.
 */
export function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const isValidEmail = email.toLowerCase().endsWith(UCA_EMAIL_SUFFIX);
    const isValidPassword = password === ADMIN_PASSWORD;

    if (!isValidEmail || !isValidPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: '2h' });

    return res.status(200).json({ token });
  } catch (err) {
    return next(err);
  }
}
