import app from './src/app.js';
import { PORT } from './src/config/environment.js';
import pool from './src/config/db.js';

async function start() {
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    console.error(
      `No se pudo conectar a la base de datos Postgres: ${err.message}`
    );
    process.exit(1);
    return;
  }

  app.listen(PORT, () => {
    console.log(`LabControl server listening on port ${PORT}`);
  });
}

start();
