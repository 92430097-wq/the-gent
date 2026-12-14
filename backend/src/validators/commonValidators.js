/**
 * Small reusable validation rules.
 */
import { param } from 'express-validator';

/** Ensures a route parameter like /:id is a positive integer. */
export const idParam = (name = 'id') =>
  param(name).isInt({ min: 1 }).withMessage(`${name} must be a positive integer.`).toInt();
