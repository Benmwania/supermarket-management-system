const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const supplierController = require('../controllers/supplier.controller');
const { authenticateToken, authorize } = require('../middleware/auth');

// Validation rules
const createSupplierValidation = [
  body('name').notEmpty().trim(),
  body('code').notEmpty().trim(),
  body('email').isEmail(),
  body('phone').notEmpty(),
  body('address').optional(),
  body('taxId').optional(),
  body('paymentTerms').optional(),
  body('leadTime').optional().isInt({ min: 0 })
];

// Routes
router.get('/', authenticateToken, supplierController.getAllSuppliers);
router.get('/:id', authenticateToken, supplierController.getSupplierById);
router.post('/', authenticateToken, authorize('ADMIN', 'MANAGER'), createSupplierValidation, supplierController.createSupplier);
router.put('/:id', authenticateToken, authorize('ADMIN', 'MANAGER'), supplierController.updateSupplier);
router.delete('/:id', authenticateToken, authorize('ADMIN'), supplierController.deleteSupplier);

module.exports = router;