const express = require('express');
const { createProduct, getProducts } = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
  .post(protect, adminOnly, createProduct)
  .get(protect, getProducts);

module.exports = router;
