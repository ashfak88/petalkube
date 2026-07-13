const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
    },
    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: [true, 'Store is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Stock quantity cannot be less than zero'],
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index to ensure only one stock entry per product per store
stockSchema.index({ product: 1, store: 1 }, { unique: true });

module.exports = mongoose.model('Stock', stockSchema);
