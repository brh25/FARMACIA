const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');


router.use(protect);


router.route('/')
  .get(productController.getAllProducts)
  .post(productController.createProduct);

router.get('/low-stock', productController.getLowStockProducts);
router.get('/check-expiring', productController.checkExpiringProducts);

router.route('/:id')
  .get(productController.getProductById)
  .put(productController.updateProduct)
  .delete(productController.deleteProduct);

router.patch('/:id/stock', productController.updateStock);

module.exports = router;