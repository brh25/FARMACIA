const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');


router.use(protect);


router.get('/sales', reportController.getSalesReport);
router.get('/products', reportController.getProductsReport);
router.get('/inventory', reportController.getInventoryReport);
router.get('/sellers', reportController.getSellersReport);
router.get('/dashboard', reportController.getDashboard);

module.exports = router;