const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/register', userController.register);
router.post('/login', userController.login);

router.use(protect);

router.get('/me', userController.getMe);
router.put('/update-profile', userController.updateProfile);
router.put('/change-password', userController.changePassword);

router.get('/', authorize('admin'), userController.getAllUsers);
router.route('/:id')
  .get(authorize('admin'), userController.getUserById)
  .put(authorize('admin'), userController.updateUser)
  .delete(authorize('admin'), userController.deleteUser);

module.exports = router;
