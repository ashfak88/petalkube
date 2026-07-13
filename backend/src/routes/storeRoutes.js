const express = require('express');
const { createStore, getStores } = require('../controllers/storeController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
  .post(protect, adminOnly, createStore)
  .get(protect, getStores);

module.exports = router;
