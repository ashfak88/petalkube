const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const chai = require('chai');
const should = chai.should();
const app = require('../src/app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Store = require('../src/models/Store');
const Stock = require('../src/models/Stock');

let mongoReplSet;
let adminToken;
let shopperToken;
let adminUser;
let shopperUser;

before(async function () {
  // Increase timeout for starting replica set
  this.timeout(120000);
  mongoReplSet = await MongoMemoryReplSet.create({
    replSet: { storageEngine: 'wiredTiger' },
    instanceOpts: [
      {
        startupTimeout: 60000
      }
    ]
  });
  const uri = mongoReplSet.getUri();
  
  // Close any existing mongoose connections
  await mongoose.disconnect();
  await mongoose.connect(uri);
});

after(async function () {
  this.timeout(15000);
  await mongoose.disconnect();
  if (mongoReplSet) {
    await mongoReplSet.stop();
  }
});

beforeEach(async () => {
  // Clear all data
  await User.deleteMany({});
  await Product.deleteMany({});
  await Store.deleteMany({});
  await Stock.deleteMany({});

  // Create test users
  const adminRes = await request(app)
    .post('/api/auth/register')
    .send({ username: 'admin', password: 'password123', role: 'admin' });
  adminToken = adminRes.body.token;
  adminUser = adminRes.body;

  const shopperRes = await request(app)
    .post('/api/auth/register')
    .send({ username: 'shopper', password: 'password123', role: 'shopper' });
  shopperToken = shopperRes.body.token;
  shopperUser = shopperRes.body;
});

describe('Multi-Store Stock Movement API Tests', () => {
  
  describe('Authorization checks', () => {
    it('should deny non-admin users from creating products', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${shopperToken}`)
        .send({ name: 'Product A', sku: 'SKUA' });

      res.status.should.equal(403);
    });

    it('should deny non-admin users from creating stores', async () => {
      const res = await request(app)
        .post('/api/stores')
        .set('Authorization', `Bearer ${shopperToken}`)
        .send({ name: 'Store A' });

      res.status.should.equal(403);
    });

    it('should deny non-admin users from adjusting stock', async () => {
      const res = await request(app)
        .post('/api/stocks/adjust')
        .set('Authorization', `Bearer ${shopperToken}`)
        .send({ product: new mongoose.Types.ObjectId(), store: new mongoose.Types.ObjectId(), quantity: 10 });

      res.status.should.equal(403);
    });

    it('should deny non-admin users from transferring stock', async () => {
      const res = await request(app)
        .post('/api/stocks/transfer')
        .set('Authorization', `Bearer ${shopperToken}`)
        .send({
          product: new mongoose.Types.ObjectId(),
          sourceStore: new mongoose.Types.ObjectId(),
          destinationStore: new mongoose.Types.ObjectId(),
          quantity: 10,
        });

      res.status.should.equal(403);
    });
  });

  describe('Core Operations', () => {
    let product;
    let storeA;
    let storeB;

    beforeEach(async () => {
      // Setup default product and stores
      const prodRes = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'iPhone 15', sku: 'IPHONE15' });
      product = prodRes.body;

      const storeARes = await request(app)
        .post('/api/stores')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'NYC Store' });
      storeA = storeARes.body;

      const storeBRes = await request(app)
        .post('/api/stores')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'LA Store' });
      storeB = storeBRes.body;
    });

    it('should adjust stock correctly (positive and negative)', async () => {
      // 1. Positive adjustment (+50)
      const res1 = await request(app)
        .post('/api/stocks/adjust')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ product: product._id, store: storeA._id, quantity: 50 });

      res1.status.should.equal(200);
      res1.body.quantity.should.equal(50);

      // 2. Negative adjustment (-20)
      const res2 = await request(app)
        .post('/api/stocks/adjust')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ product: product._id, store: storeA._id, quantity: -20 });

      res2.status.should.equal(200);
      res2.body.quantity.should.equal(30);
    });

    it('should reject negative adjustments that exceed available stock', async () => {
      // Start with 10 units
      await request(app)
        .post('/api/stocks/adjust')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ product: product._id, store: storeA._id, quantity: 10 });

      // Try adjusting -15 (which would yield -5)
      const res = await request(app)
        .post('/api/stocks/adjust')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ product: product._id, store: storeA._id, quantity: -15 });

      res.status.should.equal(400);
      res.body.error.should.include('failed');
    });

    it('should execute a correct end-to-end transfer', async () => {
      // 1. Setup initial stock in NYC Store (Store A) = 100
      await request(app)
        .post('/api/stocks/adjust')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ product: product._id, store: storeA._id, quantity: 100 });

      // 2. Transfer 40 from NYC Store (Store A) to LA Store (Store B)
      const res = await request(app)
        .post('/api/stocks/transfer')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          product: product._id,
          sourceStore: storeA._id,
          destinationStore: storeB._id,
          quantity: 40,
        });

      res.status.should.equal(200);
      res.body.sourceStock.quantity.should.equal(60);
      res.body.destinationStock.quantity.should.equal(40);

      // Verify DB values
      const dbStockA = await Stock.findOne({ product: product._id, store: storeA._id });
      const dbStockB = await Stock.findOne({ product: product._id, store: storeB._id });
      dbStockA.quantity.should.equal(60);
      dbStockB.quantity.should.equal(40);
    });

    it('should reject a transfer that exceeds available source stock', async () => {
      // Setup NYC Store (Store A) = 20
      await request(app)
        .post('/api/stocks/adjust')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ product: product._id, store: storeA._id, quantity: 20 });

      // Try transferring 25 from NYC Store (Store A) to LA Store (Store B)
      const res = await request(app)
        .post('/api/stocks/transfer')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          product: product._id,
          sourceStore: storeA._id,
          destinationStore: storeB._id,
          quantity: 25,
        });

      res.status.should.equal(400);
      res.body.error.should.include('insufficient stock');

      // Verify stocks are unmodified (NYC Store = 20, LA Store = 0/nonexistent)
      const dbStockA = await Stock.findOne({ product: product._id, store: storeA._id });
      const dbStockB = await Stock.findOne({ product: product._id, store: storeB._id });
      dbStockA.quantity.should.equal(20);
      (dbStockB === null || dbStockB.quantity === 0).should.be.true;
    });

    it('should enforce never-negative stock under concurrent requests', async function () {
      this.timeout(20000);

      // 1. Set initial stock to 10
      await request(app)
        .post('/api/stocks/adjust')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ product: product._id, store: storeA._id, quantity: 10 });

      // 2. Perform 5 concurrent transfers of 3 units (total 15 units needed, only 10 available)
      // Only 3 transfers should succeed (3 * 3 = 9), and 2 should fail.
      const transferPromises = Array.from({ length: 5 }).map(() =>
        request(app)
          .post('/api/stocks/transfer')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            product: product._id,
            sourceStore: storeA._id,
            destinationStore: storeB._id,
            quantity: 3,
          })
      );

      const results = await Promise.all(transferPromises);

      const successes = results.filter((res) => res.status === 200);
      const failures = results.filter((res) => res.status === 400);

      successes.length.should.equal(3);
      failures.length.should.equal(2);

      // 3. Verify final stock levels (NYC: 1 unit, LA: 9 units)
      const dbStockA = await Stock.findOne({ product: product._id, store: storeA._id });
      const dbStockB = await Stock.findOne({ product: product._id, store: storeB._id });
      dbStockA.quantity.should.equal(1);
      dbStockB.quantity.should.equal(9);
    });
  });
});
