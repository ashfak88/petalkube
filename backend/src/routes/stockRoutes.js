const express = require('express');
const { getStocks, adjustStock, transferStock } = require('../controllers/stockController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, getStocks);
router.post('/adjust', protect, adminOnly, adjustStock);
router.post('/transfer', protect, adminOnly, transferStock);

module.exports = router;
