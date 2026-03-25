const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const userController = require('../controllers/user.controller');
const { authenticateToken, authorize } = require('../middleware/auth');

// Validation rules
const updateUserValidation = [
  body('name').optional().trim(),
  body('phone').optional(),
  body('role').optional().isIn(['ADMIN', 'MANAGER', 'CASHIER'])
];

// Routes
router.get('/', authenticateToken, authorize('ADMIN'), userController.getAllUsers);
router.get('/:id', authenticateToken, authorize('ADMIN'), userController.getUserById);
router.put('/:id', authenticateToken, authorize('ADMIN'), updateUserValidation, userController.updateUser);
router.delete('/:id', authenticateToken, authorize('ADMIN'), userController.deleteUser);
router.post('/:id/activate', authenticateToken, authorize('ADMIN'), userController.activateUser);
router.post('/:id/deactivate', authenticateToken, authorize('ADMIN'), userController.deactivateUser);

module.exports = router;