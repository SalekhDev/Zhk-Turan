const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const { requireAuth, requireRole } = require('../middleware/auth');

router.post('/', applicationController.createApplication);
router.get('/', requireAuth, requireRole('admin', 'manager'), applicationController.getAllApplications);
router.get('/stats', requireAuth, requireRole('admin', 'manager'), applicationController.getApplicationsStats);
router.get('/status/:status', requireAuth, requireRole('admin', 'manager'), applicationController.getApplicationsByStatus);
router.get('/recent', requireAuth, requireRole('admin', 'manager'), applicationController.getRecentApplications);
router.get('/:id', requireAuth, requireRole('admin', 'manager'), applicationController.getApplicationById);
router.put('/:id', requireAuth, requireRole('admin', 'manager'), applicationController.updateApplication);
router.delete('/:id', requireAuth, requireRole('admin'), applicationController.deleteApplication);
router.post('/bulk-update', requireAuth, requireRole('admin'), applicationController.bulkUpdateApplications);
router.get('/export/csv', requireAuth, requireRole('admin'), applicationController.exportApplications);

module.exports = router;