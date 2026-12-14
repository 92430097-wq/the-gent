import { Router } from 'express';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/commonValidators.js';
import {
  listProductsRules,
  createProductRules,
  updateProductRules,
} from '../validators/productValidators.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

// Public
router.get('/', listProductsRules, validate, listProducts);
router.get('/:id', idParam(), validate, getProduct);

// Admin only
router.post('/', adminOnly, createProductRules, validate, createProduct);
router.put('/:id', adminOnly, updateProductRules, validate, updateProduct);
router.delete('/:id', adminOnly, idParam(), validate, deleteProduct);

export default router;
