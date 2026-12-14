/**
 * PostgreSQL connection pool (node-postgres).
 * Every query in the app goes through this pool and uses parameterized
 * placeholders ($1, $2, ...) so user input is never concatenated into SQL.
 */
import pg from 'pg';
import config from '../config/env.js';

const { Pool, types } = pg;

// Return NUMERIC columns (price, total) as JavaScript numbers instead of strings.
types.setTypeParser(types.builtins.NUMERIC, (value) => parseFloat(value));
// Return COUNT(*) results (BIGINT) as numbers too; our counts are small.
types.setTypeParser(types.builtins.INT8, (value) => parseInt(value, 10));

const pool = new Pool({
  connectionString: config.db.connectionString,
  ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('[db] Unexpected error on idle client', err);
});

/** Shortcut for a single query: query('SELECT ... WHERE id = $1', [id]) */
export const query = (text, params) => pool.query(text, params);

/**
 * Run several queries inside one SQL transaction.
 * The callback receives a dedicated client; if it throws, everything is rolled back.
 */
export const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export default pool;
