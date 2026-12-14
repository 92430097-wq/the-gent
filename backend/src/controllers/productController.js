/**
 * Products: public browsing (search, filter, sort, pagination) and admin CRUD.
 */
import { matchedData } from 'express-validator';
import { query } from '../db/pool.js';
import ApiError from '../utils/ApiError.js';

// Whitelist of ORDER BY clauses. The user only picks a key; the SQL text
// always comes from this object, so sorting cannot be used for SQL injection.
const SORT_SQL = {
  newest: 'p.created_at DESC, p.id DESC',
  oldest: 'p.created_at ASC, p.id ASC',
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id DESC',
  name: 'p.name ASC',
};

const SELECT_PRODUCT = `
  SELECT p.*, c.name AS category_name
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id`;

/** GET /api/products */
export const listProducts = async (req, res) => {
  // matchedData returns only the validated + sanitized query values (numbers are
  // already numbers). In Express 5 req.query itself is read-only, so we use this.
  const filters = matchedData(req, { locations: ['query'] });
  const { search, category, inStock } = filters;
  const sort = filters.sort || 'newest';
  const page = filters.page || 1;
  const limit = filters.limit || 12;

  // Build the WHERE clause step by step with numbered placeholders.
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
  }
  if (category) {
    params.push(category);
    conditions.push(`p.category_id = $${params.length}`);
  }
  if (inStock === true) {
    conditions.push('p.stock > 0');
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  // Total count (for pagination) and the current page, using the same filters.
  const countResult = await query(`SELECT COUNT(*) AS total FROM products p ${where}`, params);
  const total = countResult.rows[0].total;

  const offset = (page - 1) * limit;
  const { rows } = await query(
    `${SELECT_PRODUCT} ${where}
     ORDER BY ${SORT_SQL[sort]}
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  res.json({
    products: rows,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
};

/** GET /api/products/:id */
export const getProduct = async (req, res) => {
  const { rows } = await query(`${SELECT_PRODUCT} WHERE p.id = $1`, [req.params.id]);
  if (rows.length === 0) throw ApiError.notFound('Product not found.');
  res.json({ product: rows[0] });
};

/** Pick and clean the product fields from the request body. */
const productValues = (body) => [
  body.name,
  body.description || null,
  body.price,
  body.stock,
  body.image_url || null,
  body.sizes ? body.sizes.split(',').map((s) => s.trim()).filter(Boolean).join(',') : null,
  body.category_id || null,
];

/** POST /api/products (admin) */
export const createProduct = async (req, res) => {
  const { rows } = await query(
    `INSERT INTO products (name, description, price, stock, image_url, sizes, category_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    productValues(req.body)
  );
  const created = await query(`${SELECT_PRODUCT} WHERE p.id = $1`, [rows[0].id]);
  res.status(201).json({ product: created.rows[0] });
};

/** PUT /api/products/:id (admin) */
export const updateProduct = async (req, res) => {
  const { rowCount } = await query(
    `UPDATE products
     SET name = $1, description = $2, price = $3, stock = $4,
         image_url = $5, sizes = $6, category_id = $7, updated_at = NOW()
     WHERE id = $8`,
    [...productValues(req.body), req.params.id]
  );
  if (rowCount === 0) throw ApiError.notFound('Product not found.');

  const updated = await query(`${SELECT_PRODUCT} WHERE p.id = $1`, [req.params.id]);
  res.json({ product: updated.rows[0] });
};

/** DELETE /api/products/:id (admin)
 *  Past order_items keep their data; their product_id becomes NULL (ON DELETE SET NULL). */
export const deleteProduct = async (req, res) => {
  const { rowCount } = await query('DELETE FROM products WHERE id = $1', [req.params.id]);
  if (rowCount === 0) throw ApiError.notFound('Product not found.');
  res.json({ message: 'Product deleted.' });
};
