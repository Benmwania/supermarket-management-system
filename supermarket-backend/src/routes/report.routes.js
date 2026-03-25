const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const { authenticateToken, authorize } = require('../middleware/auth');

router.get('/sales', authenticateToken, authorize('ADMIN', 'MANAGER'), reportController.getSalesReport);
router.get('/inventory', authenticateToken, authorize('ADMIN', 'MANAGER'), reportController.getInventoryReport);
router.get('/profit-loss', authenticateToken, authorize('ADMIN', 'MANAGER'), reportController.getProfitLossReport);
router.get('/top-products', authenticateToken, authorize('ADMIN', 'MANAGER'), reportController.getTopProductsReport);

module.exports = router;