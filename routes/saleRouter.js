const express = require('express');
const router = express.Router();
const saleController = require('../controllers/saleController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .get(saleController.getAllSales)
  .post(saleController.createSale);

router.get('/my-sales', saleController.getMySales);
router.get('/report', saleController.getSalesReport);

router.route('/:id')
  .get(saleController.getSaleById);

router.patch('/:id/cancel', saleController.cancelSale);

module.exports = router;
