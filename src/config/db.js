import pg from 'pg';
import { PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE } from './environment.js';

const pool = new pg.Pool({
  host: PGHOST,
  port: Number(PGPORT),
  user: PGUSER,
  password: PGPASSWORD,
  database: PGDATABASE,
});

export function getPool() {
  return pool;
}

export default pool;
