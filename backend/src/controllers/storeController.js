const Store = require('../models/Store');

const createStore = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Store name is required' });
    }

    const cleanName = name.trim();

    const storeExists = await Store.findOne({ name: cleanName });
    if (storeExists) {
      return res.status(400).json({ error: 'Store with this name already exists' });
    }

    const store = await Store.create({
      name: cleanName,
    });

    res.status(201).json(store);
  } catch (error) {
    next(error);
  }
};

const getStores = async (req, res, next) => {
  try {
    const stores = await Store.find({}).sort({ name: 1 });
    res.json(stores);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStore,
  getStores,
};
