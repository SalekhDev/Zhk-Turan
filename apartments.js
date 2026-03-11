const express = require('express');
const router = express.Router();
const apartmentController = require('../controllers/apartmentController');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/', apartmentController.getAllApartments);
router.get('/available', apartmentController.getAvailableApartments);
router.get('/stats', apartmentController.getApartmentsStats);
router.get('/:id', apartmentController.getApartmentById);
router.post('/', requireAuth, requireRole('admin', 'manager'), apartmentController.createApartment);
router.put('/:id', requireAuth, requireRole('admin', 'manager'), apartmentController.updateApartment);
router.delete('/:id', requireAuth, requireRole('admin'), apartmentController.deleteApartment);

module.exports = router;