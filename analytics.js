const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/dashboard', requireAuth, requireRole('admin', 'manager'), analyticsController.getDashboardStats);
router.get('/applications-report', requireAuth, requireRole('admin', 'manager'), analyticsController.getApplicationsReport);

module.exports = router;