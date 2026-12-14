/**
 * Users.
 *  - Any logged-in user: update their own profile (/api/users/me).
 *  - Admins: list users, view one, change roles, delete users.
 *    An admin can never demote or delete their own account, so the store
 *    always keeps at least one admin.
 */
import bcrypt from 'bcryptjs';
import { query } from '../db/pool.js';
import ApiError from '../utils/ApiError.js';
import { PUBLIC_USER_COLUMNS } from './authController.js';

/** PUT /api/users/me */
export const updateMyProfile = async (req, res) => {
  const { name, email, phone, password, currentPassword } = req.body;

  let passwordHash = null;
  if (password) {
    // Changing the password requires the current one.
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const ok = await bcrypt.compare(currentPassword || '', rows[0].password_hash);
    if (!ok) throw ApiError.badRequest('Your current password is incorrect.');
    passwordHash = await bcrypt.hash(password, 10);
  }

  // COALESCE keeps the existing value when a field is not sent.
  // Phone: undefined = keep, '' = remove, anything else = new value.
  const { rows } = await query(
    `UPDATE users SET
       name          = COALESCE($1, name),
       email         = COALESCE($2, email),
       phone         = CASE WHEN $3::text IS NULL THEN phone ELSE NULLIF($3::text, '') END,
       password_hash = COALESCE($4, password_hash)
     WHERE id = $5
     RETURNING ${PUBLIC_USER_COLUMNS}`,
    [name ?? null, email ?? null, phone ?? null, passwordHash, req.user.id]
  );

  res.json({ user: rows[0], message: 'Profile updated.' });
};

/** GET /api/users (admin) with the number of orders per user */
export const listUsers = async (req, res) => {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at,
            COUNT(o.id) AS order_count
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC, u.id DESC`
  );
  res.json({ users: rows });
};

/** GET /api/users/:id (admin) */
export const getUser = async (req, res) => {
  const { rows } = await query(`SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = $1`, [
    req.params.id,
  ]);
  if (rows.length === 0) throw ApiError.notFound('User not found.');
  res.json({ user: rows[0] });
};

/** PATCH /api/users/:id/role (admin) */
export const changeUserRole = async (req, res) => {
  if (req.params.id === req.user.id) {
    throw ApiError.badRequest('You cannot change your own role.');
  }
  const { rows } = await query(
    `UPDATE users SET role = $1 WHERE id = $2 RETURNING ${PUBLIC_USER_COLUMNS}`,
    [req.body.role, req.params.id]
  );
  if (rows.length === 0) throw ApiError.notFound('User not found.');
  res.json({ user: rows[0], message: `Role changed to ${req.body.role}.` });
};

/** DELETE /api/users/:id (admin). Their orders are removed too (ON DELETE CASCADE). */
export const deleteUser = async (req, res) => {
  if (req.params.id === req.user.id) {
    throw ApiError.badRequest('You cannot delete your own account.');
  }
  const { rowCount } = await query('DELETE FROM users WHERE id = $1', [req.params.id]);
  if (rowCount === 0) throw ApiError.notFound('User not found.');
  res.json({ message: 'User deleted.' });
};
