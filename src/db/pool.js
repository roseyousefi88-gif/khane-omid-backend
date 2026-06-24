import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

// Railway provides DATABASE_URL automatically when you attach a Postgres plugin.
// Locally, set it in a .env file.
if (!process.env.DATABASE_URL) {
  console.warn('⚠  DATABASE_URL is not set. Attach a Postgres database on Railway, or set it in .env');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Railway Postgres requires SSL in production; locally it usually doesn't.
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export async function query(text, params) {
  return pool.query(text, params);
}
