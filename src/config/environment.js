import 'dotenv/config';

const REQUIRED_VARS = [
  'PORT',
  'PGHOST',
  'PGPORT',
  'PGUSER',
  'PGPASSWORD',
  'PGDATABASE',
  'JWT_SECRET',
  'ADMIN_PASSWORD',
];

/**
 * Valida que un objeto de entorno (p. ej. process.env) contenga todas las
 * variables requeridas por la aplicación. Función pura: no lee ni muta
 * process.env directamente, para poder testearla con un objeto simulado.
 *
 * @param {Record<string, string | undefined>} env
 * @returns {{ PORT: string, PGHOST: string, PGPORT: string, PGUSER: string,
 *             PGPASSWORD: string, PGDATABASE: string, JWT_SECRET: string,
 *             ADMIN_PASSWORD: string }}
 * @throws {Error} si falta alguna variable requerida
 */
export function validateEnvironment(env) {
  const missing = REQUIRED_VARS.filter((key) => {
    const value = env[key];
    return value === undefined || value === null || value === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno requeridas: ${missing.join(', ')}. ` +
        'Revisa tu archivo .env (ver .env.example).'
    );
  }

  return {
    PORT: env.PORT,
    PGHOST: env.PGHOST,
    PGPORT: env.PGPORT,
    PGUSER: env.PGUSER,
    PGPASSWORD: env.PGPASSWORD,
    PGDATABASE: env.PGDATABASE,
    JWT_SECRET: env.JWT_SECRET,
    ADMIN_PASSWORD: env.ADMIN_PASSWORD,
  };
}

const validated = validateEnvironment(process.env);

export const PORT = validated.PORT;
export const PGHOST = validated.PGHOST;
export const PGPORT = validated.PGPORT;
export const PGUSER = validated.PGUSER;
export const PGPASSWORD = validated.PGPASSWORD;
export const PGDATABASE = validated.PGDATABASE;
export const JWT_SECRET = validated.JWT_SECRET;
export const ADMIN_PASSWORD = validated.ADMIN_PASSWORD;
