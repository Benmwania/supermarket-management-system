const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const purchaseOrderController = require('../controllers/purchaseOrder.controller');
const { authenticateToken, authorize } = require('../middleware/auth');

// Validation rules
const createOrderValidation = [
  body('supplierId').notEmpty(),
  body('items').isArray({ min: 1 }),
  body('items.*.productId').notEmpty(),
  body('items.*.quantity').isInt({ min: 1 }),
  body('items.*.unitCost').isFloat({ min: 0 }),
  body('expectedDate').optional().isISO8601(),
  body('notes').optional()
];

// Routes
router.get('/', authenticateToken, purchaseOrderController.getAllOrders);
router.get('/:id', authenticateToken, purchaseOrderController.getOrderById);
router.post('/', authenticateToken, authorize('ADMIN', 'MANAGER'), createOrderValidation, purchaseOrderController.createOrder);
router.put('/:id/status', authenticateToken, authorize('ADMIN', 'MANAGER'), purchaseOrderController.updateOrderStatus);
router.post('/:id/receive', authenticateToken, authorize('ADMIN', 'MANAGER'), purchaseOrderController.receiveOrder);
router.delete('/:id', authenticateToken, authorize('ADMIN'), purchaseOrderController.deleteOrder);

module.exports = router;