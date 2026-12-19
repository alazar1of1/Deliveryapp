const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { OAuth2Client } = require('google-auth-library');

process.env.JWT_SECRET = 'test_secret_key_for_delivery_app';

const app = require('../app');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');

let mongod;
let adminToken;
let customerToken;
let secondCustomerToken;
let deliveryToken;
let deliveryUserId;
let categoryId;
let productId;
let orderId;
let uploadedFilePath;

describe('Delivery Management API End-to-End Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await mongoose.connect(mongod.getUri());

    await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      phone: '111-111-1111',
      password: 'password123',
      role: 'admin',
    });
  });

  after(async () => {
    if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
      fs.unlinkSync(uploadedFilePath);
    }
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('registers customers safely (forcing customer role) and logs in admin', async () => {
    const mismatchRes = await request(app).post('/api/auth/register').send({
      name: 'Mismatch User',
      email: 'mismatch@test.com',
      password: 'password123',
      confirmPassword: 'differentpassword',
    });
    assert.equal(mismatchRes.status, 400);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Customer',
      email: 'alice@test.com',
      password: 'password123',
      confirmPassword: 'password123',
      role: 'admin', // should be ignored and forced to customer
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.user.role, 'customer');
    customerToken = regRes.body.token;

    const regRes2 = await request(app).post('/api/auth/register').send({
      name: 'Bob Customer',
      email: 'bob@test.com',
      password: 'password123',
      confirmPassword: 'password123',
    });
    assert.equal(regRes2.status, 201);
    secondCustomerToken = regRes2.body.token;

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'password123',
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.body.user.role, 'admin');
    adminToken = adminLogin.body.token;
  });

  it('enforces RBAC on admin routes', async () => {
    const unauth = await request(app).get('/api/admin/stats');
    assert.equal(unauth.status, 401);

    const custForbidden = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(custForbidden.status, 403);
  });

  it('allows admin to manage categories and products (including image upload)', async () => {
    const catRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Meals', description: 'Hot prepared meals' });
    assert.equal(catRes.status, 201);
    categoryId = catRes.body._id;

    // Create a tiny valid PNG buffer for multipart upload test
    const pngBuffer = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );

    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Grilled Salmon Bowl')
      .field('description', 'Fresh grilled salmon over brown rice')
      .field('price', '18.5')
      .field('stock', '10')
      .field('category', categoryId)
      .attach('image', pngBuffer, 'salmon.png');

    assert.equal(prodRes.status, 201);
    assert.equal(prodRes.body.name, 'Grilled Salmon Bowl');
    assert.match(prodRes.body.image, /^\/uploads\/.+-salmon\.png$/);
    productId = prodRes.body._id;
    uploadedFilePath = path.join(__dirname, '..', prodRes.body.image.replace(/^\//, ''));

    const searchRes = await request(app).get('/api/products?search=Salmon');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.length, 1);
  });

  it('allows admin to create, update, and list delivery staff', async () => {
    const createStaff = await request(app)
      .post('/api/admin/delivery-staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Courier One',
        email: 'courier1@test.com',
        phone: '555-9001',
        password: 'password123',
      });
    assert.equal(createStaff.status, 201);
    assert.equal(createStaff.body.role, 'delivery');
    deliveryUserId = createStaff.body._id;

    const editStaff = await request(app)
      .put(`/api/admin/delivery-staff/${deliveryUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Courier One Updated',
        email: 'courier1@test.com',
        phone: '555-9002',
      });
    assert.equal(editStaff.status, 200);
    assert.equal(editStaff.body.name, 'Courier One Updated');

    const loginDelivery = await request(app).post('/api/auth/login').send({
      email: 'courier1@test.com',
      password: 'password123',
    });
    assert.equal(loginDelivery.status, 200);
    deliveryToken = loginDelivery.body.token;
  });

  it('runs the full order workflow from customer checkout to delivery completion', async () => {
    // Reject non-COD payment methods
    const badPayment = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Alice Customer',
        phone: '555-0001',
        deliveryAddress: '123 Maple Street',
        paymentMethod: 'Credit Card',
        products: [{ product: productId, quantity: 2 }],
      });
    assert.equal(badPayment.status, 400);

    // Place valid Cash on Delivery order
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Alice Customer',
        phone: '555-0001',
        deliveryAddress: '123 Maple Street',
        paymentMethod: 'Cash on Delivery',
        products: [{ product: productId, quantity: 2 }],
      });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.totalPrice, 37);
    assert.equal(orderRes.body.orderStatus, 'Pending');
    assert.equal(orderRes.body.paymentMethod, 'Cash on Delivery');
    orderId = orderRes.body._id;

    // Verify stock decremented from 10 to 8
    const updatedProduct = await Product.findById(productId);
    assert.equal(updatedProduct.stock, 8);

    // Second customer cannot view Alice's order
    const forbiddenOrder = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${secondCustomerToken}`);
    assert.equal(forbiddenOrder.status, 403);

    // Admin stats reflect 2 customers, 1 product, 1 order, 1 pending order
    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.status, 200);
    assert.deepEqual(statsRes.body, {
      totalCustomers: 2,
      totalProducts: 1,
      totalOrders: 1,
      pendingOrders: 1,
    });

    // Admin assigns delivery person
    const assignRes = await request(app)
      .put(`/api/orders/${orderId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deliveryPersonId: deliveryUserId });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.orderStatus, 'Assigned');

    // Delivery person views assigned orders
    const assignedList = await request(app)
      .get('/api/delivery/orders')
      .set('Authorization', `Bearer ${deliveryToken}`);
    assert.equal(assignedList.status, 200);
    assert.equal(assignedList.body.length, 1);

    // Delivery person accepts order
    const acceptRes = await request(app)
      .put(`/api/delivery/orders/${orderId}/accept`)
      .set('Authorization', `Bearer ${deliveryToken}`);
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.deliveryAccepted, true);

    // Delivery person updates to Out for Delivery
    const outRes = await request(app)
      .put(`/api/delivery/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${deliveryToken}`)
      .send({ orderStatus: 'Out for Delivery' });
    assert.equal(outRes.status, 200);
    assert.equal(outRes.body.orderStatus, 'Out for Delivery');

    // Delivery person updates to Delivered
    const deliveredRes = await request(app)
      .put(`/api/delivery/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${deliveryToken}`)
      .send({ orderStatus: 'Delivered' });
    assert.equal(deliveredRes.status, 200);
    assert.equal(deliveredRes.body.orderStatus, 'Delivered');
    assert.equal(deliveredRes.body.paymentStatus, 'Paid');

    // Completed history contains the delivered order
    const historyRes = await request(app)
      .get('/api/delivery/orders?history=true')
      .set('Authorization', `Bearer ${deliveryToken}`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.length, 1);
  });

  it('restores stock when admin cancels a pending order', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Alice Customer',
        phone: '555-0001',
        deliveryAddress: '789 Pine Ave',
        paymentMethod: 'Cash on Delivery',
        products: [{ product: productId, quantity: 3 }],
      });
    assert.equal(orderRes.status, 201);

    const cancelRes = await request(app)
      .put(`/api/orders/${orderRes.body._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ orderStatus: 'Cancelled' });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.orderStatus, 'Cancelled');

    const productAfterCancel = await Product.findById(productId);
    assert.equal(productAfterCancel.stock, 8);
  });

  it('allows customer to share/update location and exposes it to assigned delivery person', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Alice Customer',
        phone: '555-0001',
        deliveryAddress: '456 Oak Blvd',
        paymentMethod: 'Cash on Delivery',
        customerLocation: { latitude: 9.0192, longitude: 38.7525, accuracy: 15 },
        products: [{ product: productId, quantity: 1 }],
      });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.customerLocation.latitude, 9.0192);
    assert.equal(orderRes.body.customerLocation.longitude, 38.7525);
    const trackedOrderId = orderRes.body._id;

    // Assign delivery person
    const assignRes = await request(app)
      .put(`/api/orders/${trackedOrderId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deliveryPersonId: deliveryUserId });
    assert.equal(assignRes.status, 200);

    // Another customer cannot update Alice's shared location
    const forbiddenLoc = await request(app)
      .put(`/api/orders/${trackedOrderId}/location`)
      .set('Authorization', `Bearer ${secondCustomerToken}`)
      .send({ latitude: 9.05, longitude: 38.76 });
    assert.equal(forbiddenLoc.status, 403);

    // Reject invalid coordinates
    const invalidLoc = await request(app)
      .put(`/api/orders/${trackedOrderId}/location`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ latitude: 120, longitude: 38.76 });
    assert.equal(invalidLoc.status, 400);

    // Customer updates live location
    const updateLoc = await request(app)
      .put(`/api/orders/${trackedOrderId}/location`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ latitude: 9.0331, longitude: 38.7501, accuracy: 10 });
    assert.equal(updateLoc.status, 200);
    assert.equal(updateLoc.body.customerLocation.latitude, 9.0331);
    assert.equal(updateLoc.body.customerLocation.longitude, 38.7501);

    // Assigned delivery person sees the updated customer location
    const deliveryList = await request(app)
      .get('/api/delivery/orders?history=false')
      .set('Authorization', `Bearer ${deliveryToken}`);
    assert.equal(deliveryList.status, 200);
    const matched = deliveryList.body.find((o) => o._id === trackedOrderId);
    assert.ok(matched);
    assert.equal(matched.customerLocation.latitude, 9.0331);
    assert.equal(matched.customerLocation.longitude, 38.7501);
  });

  it('supports verified Google OAuth registration and sign-in safely', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    const unconfigured = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'fake-token' });
    assert.equal(unconfigured.status, 503);

    process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
    const originalVerify = OAuth2Client.prototype.verifyIdToken;

    try {
      OAuth2Client.prototype.verifyIdToken = async () => ({
        getPayload: () => ({
          sub: 'google-sub-123',
          email: 'googleuser@test.com',
          email_verified: true,
          name: 'Google Customer',
        }),
      });

      const firstGoogleRes = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'valid-google-id-token' });
      assert.equal(firstGoogleRes.status, 200);
      assert.equal(firstGoogleRes.body.user.role, 'customer');
      assert.equal(firstGoogleRes.body.user.authProvider, 'google');
      assert.ok(firstGoogleRes.body.token);

      // Re-authenticating with Google returns the same user without duplicating
      const secondGoogleRes = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'valid-google-id-token' });
      assert.equal(secondGoogleRes.status, 200);
      assert.equal(secondGoogleRes.body.user._id, firstGoogleRes.body.user._id);

      // Password login on passwordless Google account returns 401 cleanly
      const passwordAttempt = await request(app).post('/api/auth/login').send({
        email: 'googleuser@test.com',
        password: 'password123',
      });
      assert.equal(passwordAttempt.status, 401);

      // Unverified Google email is rejected
      OAuth2Client.prototype.verifyIdToken = async () => ({
        getPayload: () => ({
          sub: 'google-sub-999',
          email: 'unverified@test.com',
          email_verified: false,
          name: 'Unverified User',
        }),
      });
      const unverifiedRes = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'unverified-token' });
      assert.equal(unverifiedRes.status, 401);
    } finally {
      OAuth2Client.prototype.verifyIdToken = originalVerify;
      delete process.env.GOOGLE_CLIENT_ID;
    }
  });
});
