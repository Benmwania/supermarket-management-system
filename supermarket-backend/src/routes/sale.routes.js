const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const saleController = require('../controllers/sale.controller');
const { authenticateToken, authorize } = require('../middleware/auth');

const createSaleValidation = [
  body('items').isArray({ min: 1 }),
  body('items.*.productId').notEmpty(),
  body('items.*.quantity').isInt({ min: 1 }),
  body('paymentMethod').isIn(['CASH', 'CARD', 'MOBILE_MONEY']),
  body('customerName').optional().trim(),
  body('customerEmail').optional().isEmail(),
  body('customerPhone').optional(),
  body('discount').optional().isFloat({ min: 0 }),
  body('discountType').optional().isIn(['PERCENTAGE', 'FIXED'])
];

router.get('/', authenticateToken, saleController.getAllSales);
router.get('/today', authenticateToken, saleController.getTodaySales);
router.get('/:id', authenticateToken, saleController.getSaleById);
router.get('/invoice/:invoiceNo', authenticateToken, saleController.getSaleByInvoice);

router.post('/', 
  authenticateToken,
  createSaleValidation,
  saleController.createSale
);

router.post('/:id/refund',
  authenticateToken,
  authorize('ADMIN', 'MANAGER'),
  saleController.refundSale
);

router.post('/:id/void',
  authenticateToken,
  authorize('ADMIN', 'MANAGER'),
  saleController.voidSale
);

module.exports = router;