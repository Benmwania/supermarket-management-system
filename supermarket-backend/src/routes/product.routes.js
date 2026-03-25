const express = require('express');
const router = express.Router();
const { body, query } = require('express-validator');
const productController = require('../controllers/product.controller');
const { authenticateToken, authorize } = require('../middleware/auth');

// Validation
const createProductValidation = [
  body('barcode').notEmpty().trim(),
  body('name').notEmpty().trim(),
  body('category').notEmpty(),
  body('price').isFloat({ min: 0 }),
  body('cost').isFloat({ min: 0 }),
  body('supplierId').notEmpty(),
  body('stock').optional().isInt({ min: 0 }),
  body('minStock').optional().isInt({ min: 0 })
];

// Routes
router.get('/', authenticateToken, productController.getAllProducts);
router.get('/low-stock', authenticateToken, productController.getLowStockProducts);
router.get('/expiring', authenticateToken, productController.getExpiringProducts);
router.get('/:id', authenticateToken, productController.getProductById);
router.get('/barcode/:barcode', authenticateToken, productController.getProductByBarcode);

router.post('/', 
  authenticateToken, 
  authorize('ADMIN', 'MANAGER'),
  createProductValidation,
  productController.createProduct
);

router.put('/:id',
  authenticateToken,
  authorize('ADMIN', 'MANAGER'),
  productController.updateProduct
);

router.delete('/:id',
  authenticateToken,
  authorize('ADMIN'),
  productController.deleteProduct
);

router.post('/:id/adjust-stock',
  authenticateToken,
  authorize('ADMIN', 'MANAGER'),
  productController.adjustStock
);

module.exports = router;