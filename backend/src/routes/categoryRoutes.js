import { Router } from 'express';
import {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/commonValidators.js';
import { categoryBodyRules } from '../validators/productValidators.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

// Public
router.get('/', listCategories);
router.get('/:id', idParam(), validate, getCategory);

// Admin only
router.post('/', adminOnly, categoryBodyRules, validate, createCategory);
router.put('/:id', adminOnly, idParam(), categoryBodyRules, validate, updateCategory);
router.delete('/:id', adminOnly, idParam(), validate, deleteCategory);

export default router;
