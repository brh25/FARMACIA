const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const { protect } = require('../middleware/authMiddleware');


router.use(protect);


router.route('/')
  .get(alertController.getAllAlerts);

router.get('/unread', alertController.getUnreadAlerts);
router.get('/stats', alertController.getAlertStats);
router.post('/generate', alertController.generateAllAlerts);
router.delete('/clean-old', alertController.cleanOldAlerts);
router.patch('/mark-all-read', alertController.markAllAsRead);

router.route('/:id')
  .get(alertController.getAlertById)
  .delete(alertController.deleteAlert);

router.patch('/:id/read', alertController.markAsRead);

module.exports = router;