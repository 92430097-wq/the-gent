/**
 * Runs after a list of express-validator rules.
 * If any rule failed, respond with 400 and a list of { field, message } errors.
 *
 *   router.post('/', [body('email').isEmail()], validate, handler)
 */
import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((err) => ({ field: err.path, message: err.msg }));
  // The first message becomes the main "error" so the frontend can show it directly.
  return next(ApiError.badRequest(errors[0].message, errors));
};

export default validate;
