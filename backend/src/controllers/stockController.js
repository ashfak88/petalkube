const mongoose = require('mongoose');
const Stock = require('../models/Stock');
const Product = require('../models/Product');
const Store = require('../models/Store');

const getStocks = async (req, res, next) => {
  try {
    const query = {};
    
    if (req.query.threshold !== undefined) {
      const threshold = parseInt(req.query.threshold, 10);
      if (isNaN(threshold)) {
        return res.status(400).json({ error: 'Threshold query parameter must be a valid number' });
      }
      query.quantity = { $lte: threshold };
    }

    const stocks = await Stock.find(query)
      .populate('product')
      .populate('store')
      .sort({ quantity: 1 });

    res.json(stocks);
  } catch (error) {
    next(error);
  }
};

const adjustStock = async (req, res, next) => {
  try {
    const { product: productId, store: storeId, quantity: delta } = req.body;

    if (!productId || !storeId || delta === undefined) {
      return res.status(400).json({ error: 'Product ID, Store ID, and quantity delta are required' });
    }

    const intDelta = parseInt(delta, 10);
    if (isNaN(intDelta) || intDelta === 0) {
      return res.status(400).json({ error: 'Quantity delta must be a non-zero integer' });
    }

    const productExists = await Product.findById(productId);
    if (!productExists) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const storeExists = await Store.findById(storeId);
    if (!storeExists) {
      return res.status(404).json({ error: 'Store not found' });
    }

    if (intDelta > 0) {
      const updatedStock = await Stock.findOneAndUpdate(
        { product: productId, store: storeId },
        { $inc: { quantity: intDelta } },
        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
      ).populate('product store');

      return res.json(updatedStock);
    } else {
      const decrementVal = -intDelta;
      const updatedStock = await Stock.findOneAndUpdate(
        {
          product: productId,
          store: storeId,
          quantity: { $gte: decrementVal },
        },
        { $inc: { quantity: intDelta } },
        { new: true, runValidators: true }
      ).populate('product store');

      if (!updatedStock) {
        return res.status(400).json({
          error: 'Adjustment failed: stock entry does not exist or adjustment would result in negative stock',
        });
      }

      return res.json(updatedStock);
    }
  } catch (error) {
    next(error);
  }
};

const transferStock = async (req, res, next) => {
  const { product: productId, sourceStore: sourceStoreId, destinationStore: destinationStoreId, quantity } = req.body;

  if (!productId || !sourceStoreId || !destinationStoreId || quantity === undefined) {
    return res.status(400).json({ error: 'Product, source store, destination store, and quantity are required' });
  }

  const transferQty = parseInt(quantity, 10);
  if (isNaN(transferQty) || transferQty <= 0) {
    return res.status(400).json({ error: 'Transfer quantity must be a positive integer' });
  }

  if (sourceStoreId.toString() === destinationStoreId.toString()) {
    return res.status(400).json({ error: 'Source and destination store must be different' });
  }

  const maxRetries = 10;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const session = await mongoose.startSession();
    try {
      session.startTransaction();

      const productExists = await Product.findById(productId).session(session);
      if (!productExists) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ error: 'Product not found' });
      }

      const sourceStoreExists = await Store.findById(sourceStoreId).session(session);
      const destStoreExists = await Store.findById(destinationStoreId).session(session);
      if (!sourceStoreExists || !destStoreExists) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ error: 'One or both stores not found' });
      }

      const sourceStock = await Stock.findOneAndUpdate(
        {
          product: productId,
          store: sourceStoreId,
          quantity: { $gte: transferQty },
        },
        { $inc: { quantity: -transferQty } },
        { new: true, session }
      );

      if (!sourceStock) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({
          error: 'Transfer failed: insufficient stock at the source store or stock entry does not exist',
        });
      }

      const destStock = await Stock.findOneAndUpdate(
        { product: productId, store: destinationStoreId },
        { $inc: { quantity: transferQty } },
        { upsert: true, new: true, setDefaultsOnInsert: true, session }
      );

      await session.commitTransaction();
      session.endSession();

      return res.json({
        message: 'Transfer successful',
        sourceStock,
        destinationStock: destStock,
      });
    } catch (error) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      session.endSession();

      const isTransient = error.errorLabels && error.errorLabels.includes('TransientTransactionError');
      if (isTransient && attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 50 + 10));
        continue;
      }

      return next(error);
    }
  }
};

module.exports = {
  getStocks,
  adjustStock,
  transferStock,
};
