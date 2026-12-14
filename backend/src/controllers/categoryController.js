/**
 * Categories: public list, admin create / update / delete.
 */
import { query } from '../db/pool.js';
import ApiError from '../utils/ApiError.js';

/** GET /api/categories (includes how many products each category has) */
export const listCategories = async (req, res) => {
  const { rows } = await query(
    `SELECT c.id, c.name, c.description, COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name`
  );
  res.json({ categories: rows });
};

/** GET /api/categories/:id */
export const getCategory = async (req, res) => {
  const { rows } = await query('SELECT * FROM categories WHERE id = $1', [req.params.id]);
  if (rows.length === 0) throw ApiError.notFound('Category not found.');
  res.json({ category: rows[0] });
};

/** POST /api/categories (admin). Duplicate names -> 409 via errorHandler. */
export const createCategory = async (req, res) => {
  const { name, description } = req.body;
  const { rows } = await query(
    'INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING *',
    [name, description || null]
  );
  res.status(201).json({ category: rows[0] });
};

/** PUT /api/categories/:id (admin) */
export const updateCategory = async (req, res) => {
  const { name, description } = req.body;
  const { rows } = await query(
    'UPDATE categories SET name = $1, description = $2 WHERE id = $3 RETURNING *',
    [name, description || null, req.params.id]
  );
  if (rows.length === 0) throw ApiError.notFound('Category not found.');
  res.json({ category: rows[0] });
};

/** DELETE /api/categories/:id (admin)
 *  Products in this category are kept; their category_id becomes NULL (ON DELETE SET NULL). */
export const deleteCategory = async (req, res) => {
  const { rowCount } = await query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  if (rowCount === 0) throw ApiError.notFound('Category not found.');
  res.json({ message: 'Category deleted.' });
};
