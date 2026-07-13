const Product = require('../models/Product');

const createProduct = async (req, res, next) => {
  try {
    const { name, sku } = req.body;

    if (!name || !sku) {
      return res.status(400).json({ error: 'Product name and SKU are required' });
    }

    const cleanSku = sku.toUpperCase().trim();

    const skuExists = await Product.findOne({ sku: cleanSku });
    if (skuExists) {
      return res.status(400).json({ error: 'Product with this SKU already exists' });
    }

    const product = await Product.create({
      name: name.trim(),
      sku: cleanSku,
    });

    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getProducts,
};
