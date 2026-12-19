const express = require('express');
const { body, param } = require('express-validator');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const handleValidation = require('../middleware/validate');

const router = express.Router();

const restoreOrderStock = async (orderProducts) => {
  for (const item of orderProducts) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity },
    });
  }
};

// @route   POST /api/orders
// @desc    Place a new order (Customer only, Cash on Delivery only)
// @access  Customer
router.post(
  '/',
  protect,
  authorize('customer'),
  [
    body('customerName').trim().notEmpty().withMessage('Full name is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('deliveryAddress').trim().notEmpty().withMessage('Delivery address is required'),
    body('products')
      .isArray({ min: 1 })
      .withMessage('Order must include at least one product'),
    body('products.*.product').isMongoId().withMessage('Valid product ID is required'),
    body('products.*.quantity')
      .isInt({ min: 1 })
      .withMessage('Product quantity must be at least 1'),
    body('customerLocation.latitude')
      .optional({ values: 'null' })
      .isFloat({ min: -90, max: 90 })
      .withMessage('Latitude must be between -90 and 90'),
    body('customerLocation.longitude')
      .optional({ values: 'null' })
      .isFloat({ min: -180, max: 180 })
      .withMessage('Longitude must be between -180 and 180'),
  ],
  handleValidation,
  async (req, res, next) => {
    const decrementedItems = [];
    try {
      const {
        customerName,
        phone,
        deliveryAddress,
        products,
        paymentMethod,
        customerLocation,
      } = req.body;

      if (paymentMethod && paymentMethod !== 'Cash on Delivery') {
        return res.status(400).json({
          message: 'Only Cash on Delivery is supported',
        });
      }

      // Combine duplicate product entries if sent
      const quantityMap = new Map();
      for (const entry of products) {
        const key = String(entry.product);
        quantityMap.set(key, (quantityMap.get(key) || 0) + Number(entry.quantity));
      }

      const orderItems = [];
      let totalPrice = 0;

      for (const [productId, quantity] of quantityMap.entries()) {
        const updatedProduct = await Product.findOneAndUpdate(
          { _id: productId, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { new: true }
        );

        if (!updatedProduct) {
          const existing = await Product.findById(productId);
          await restoreOrderStock(decrementedItems);
          if (!existing) {
            return res.status(404).json({ message: 'One or more products no longer exist' });
          }
          return res.status(400).json({
            message: `Insufficient stock for "${existing.name}". Available: ${existing.stock}`,
          });
        }

        decrementedItems.push({ product: updatedProduct._id, quantity });
        orderItems.push({
          product: updatedProduct._id,
          name: updatedProduct.name,
          image: updatedProduct.image,
          quantity,
          price: updatedProduct.price,
        });
        totalPrice += updatedProduct.price * quantity;
      }

      const hasValidLocation =
        customerLocation &&
        Number.isFinite(Number(customerLocation.latitude)) &&
        Number.isFinite(Number(customerLocation.longitude));

      const order = await Order.create({
        customer: req.user._id,
        customerName,
        phone,
        deliveryAddress,
        customerLocation: hasValidLocation
          ? {
              latitude: Number(customerLocation.latitude),
              longitude: Number(customerLocation.longitude),
              accuracy: customerLocation.accuracy ? Number(customerLocation.accuracy) : null,
              sharedAt: new Date(),
            }
          : { latitude: null, longitude: null, accuracy: null, sharedAt: null },
        products: orderItems,
        totalPrice: Number(totalPrice.toFixed(2)),
        paymentMethod: 'Cash on Delivery',
        paymentStatus: 'Pending',
        orderStatus: 'Pending',
      });

      const populated = await Order.findById(order._id)
        .populate('customer', 'name email phone')
        .populate('assignedDeliveryPerson', 'name phone email');

      res.status(201).json(populated);
    } catch (error) {
      await restoreOrderStock(decrementedItems);
      next(error);
    }
  }
);

// @route   GET /api/orders/my-orders
// @desc    Get logged-in customer's own order history
// @access  Customer
router.get('/my-orders', protect, authorize('customer'), async (req, res, next) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate('assignedDeliveryPerson', 'name phone')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/orders
// @desc    Get all orders (Admin only)
// @access  Admin
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.orderStatus = req.query.status;
    }

    const orders = await Order.find(filter)
      .populate('customer', 'name email phone')
      .populate('assignedDeliveryPerson', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/orders/:id
// @desc    Get single order (owner customer, assigned delivery person, or admin)
// @access  Private
router.get(
  '/:id',
  protect,
  [param('id').isMongoId().withMessage('Invalid order ID')],
  handleValidation,
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id)
        .populate('customer', 'name email phone')
        .populate('assignedDeliveryPerson', 'name email phone');

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      const isAdmin = req.user.role === 'admin';
      const isOwner =
        req.user.role === 'customer' && order.customer._id.equals(req.user._id);
      const isAssignedDelivery =
        req.user.role === 'delivery' &&
        order.assignedDeliveryPerson &&
        order.assignedDeliveryPerson._id.equals(req.user._id);

      if (!isAdmin && !isOwner && !isAssignedDelivery) {
        return res.status(403).json({ message: 'Access denied to this order' });
      }

      res.json(order);
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/orders/:id/assign
// @desc    Assign delivery person to order
// @access  Admin
router.put(
  '/:id/assign',
  protect,
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid order ID'),
    body('deliveryPersonId').isMongoId().withMessage('Valid delivery person is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (['Delivered', 'Cancelled'].includes(order.orderStatus)) {
        return res.status(400).json({
          message: `Cannot assign delivery staff to a ${order.orderStatus} order`,
        });
      }

      const deliveryUser = await User.findOne({
        _id: req.body.deliveryPersonId,
        role: 'delivery',
      });
      if (!deliveryUser) {
        return res.status(404).json({ message: 'Delivery person not found' });
      }

      order.assignedDeliveryPerson = deliveryUser._id;
      order.deliveryAccepted = false;
      order.orderStatus = 'Assigned';
      await order.save();

      const populated = await Order.findById(order._id)
        .populate('customer', 'name email phone')
        .populate('assignedDeliveryPerson', 'name email phone');

      res.json(populated);
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/orders/:id/status
// @desc    Admin updates order status or cancels order
// @access  Admin
router.put(
  '/:id/status',
  protect,
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid order ID'),
    body('orderStatus')
      .isIn(['Pending', 'Assigned', 'Out for Delivery', 'Delivered', 'Cancelled'])
      .withMessage('Invalid order status'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      const nextStatus = req.body.orderStatus;
      const previousStatus = order.orderStatus;

      if (previousStatus === 'Cancelled' && nextStatus !== 'Cancelled') {
        return res.status(400).json({ message: 'Cancelled orders cannot be reopened' });
      }

      if (nextStatus === 'Assigned' && !order.assignedDeliveryPerson) {
        return res.status(400).json({
          message: 'Assign a delivery person before setting status to Assigned',
        });
      }

      // Restore stock when transitioning into Cancelled
      if (nextStatus === 'Cancelled' && previousStatus !== 'Cancelled') {
        await restoreOrderStock(order.products);
      }

      order.orderStatus = nextStatus;
      if (nextStatus === 'Delivered') {
        order.paymentStatus = 'Paid';
      }
      await order.save();

      const populated = await Order.findById(order._id)
        .populate('customer', 'name email phone')
        .populate('assignedDeliveryPerson', 'name email phone');

      res.json(populated);
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/orders/:id/location
// @desc    Customer shares or updates their delivery location for an active order
// @access  Customer
router.put(
  '/:id/location',
  protect,
  authorize('customer'),
  [
    param('id').isMongoId().withMessage('Invalid order ID'),
    body('latitude')
      .isFloat({ min: -90, max: 90 })
      .withMessage('Valid latitude (-90 to 90) is required'),
    body('longitude')
      .isFloat({ min: -180, max: 180 })
      .withMessage('Valid longitude (-180 to 180) is required'),
    body('accuracy').optional({ values: 'null' }).isFloat({ min: 0 }),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (!order.customer.equals(req.user._id)) {
        return res.status(403).json({ message: 'Access denied to this order' });
      }

      if (['Delivered', 'Cancelled'].includes(order.orderStatus)) {
        return res.status(400).json({
          message: `Cannot update location for a ${order.orderStatus} order`,
        });
      }

      order.customerLocation = {
        latitude: Number(req.body.latitude),
        longitude: Number(req.body.longitude),
        accuracy: req.body.accuracy ? Number(req.body.accuracy) : null,
        sharedAt: new Date(),
      };
      await order.save();

      const populated = await Order.findById(order._id).populate(
        'assignedDeliveryPerson',
        'name phone'
      );
      res.json(populated);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
