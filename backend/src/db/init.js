/**
 * Database bootstrap, run once when the server starts:
 *   1. Execute schema.sql (CREATE TABLE IF NOT EXISTS ...)
 *   2. Make sure the default admin account exists
 *   3. Insert sample categories + products if the store is empty
 *
 * This matters on Render's free tier, which has no shell to run migrations by hand.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { query, withTransaction } from './pool.js';
import config from '../config/env.js';
import { categories, products } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Run the full schema file. */
const runSchema = async () => {
  const sql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  await query(sql);
  console.log('[db] Schema is up to date');
};

/** Create the admin from the ADMIN_* env vars if no user has that e-mail yet. */
const seedAdmin = async () => {
  const { name, email, password } = config.admin;
  const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rowCount > 0) return;

  const passwordHash = await bcrypt.hash(password, 10);
  await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')`,
    [name, email.toLowerCase(), passwordHash]
  );
  console.log(`[db] Default admin created: ${email}`);
};

/** Insert sample categories and products only when the products table is empty. */
const seedCatalog = async () => {
  const { rows } = await query('SELECT COUNT(*) AS count FROM products');
  if (rows[0].count > 0) return;

  await withTransaction(async (client) => {
    // Insert categories and remember their ids by name
    const categoryIds = {};
    for (const cat of categories) {
      const result = await client.query(
        `INSERT INTO categories (name, description) VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
         RETURNING id`,
        [cat.name, cat.description]
      );
      categoryIds[cat.name] = result.rows[0].id;
    }

    for (const p of products) {
      await client.query(
        `INSERT INTO products (name, description, price, stock, image_url, sizes, category_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [p.name, p.description, p.price, p.stock, p.image_url, p.sizes, categoryIds[p.category]]
      );
    }
  });
  console.log(`[db] Seeded ${categories.length} categories and ${products.length} products`);
};

export const initDatabase = async () => {
  await runSchema();
  await seedAdmin();
  await seedCatalog();
};

export default initDatabase;
