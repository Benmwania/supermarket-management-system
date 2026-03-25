const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { authenticateToken } = require('../middleware/auth');

router.get('/stats', authenticateToken, dashboardController.getStats);
router.get('/sales-chart', authenticateToken, dashboardController.getSalesChart);
router.get('/top-products', authenticateToken, dashboardController.getTopProducts);
router.get('/recent-activities', authenticateToken, dashboardController.getRecentActivities);
router.get('/inventory-alerts', authenticateToken, dashboardController.getInventoryAlerts);

module.exports = router;