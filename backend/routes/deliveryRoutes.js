const express = require('express');
const { body, param } = require('express-validator');
const Order = require('../models/Order');
const { protect, authorize } = require('../middleware/auth');
const handleValidation = require('../middleware/validate');

const router = express.Router();

// All delivery routes require authenticated delivery personnel
router.use(protect, authorize('delivery'));

// @route   GET /api/delivery/orders
// @desc    Get orders assigned to the logged-in delivery person
// @access  Delivery
router.get('/orders', async (req, res, next) => {
  try {
    const filter = { assignedDeliveryPerson: req.user._id };
    if (req.query.history === 'true') {
      filter.orderStatus = 'Delivered';
    } else if (req.query.history === 'false') {
      filter.orderStatus = { $in: ['Assigned', 'Out for Delivery'] };
    }

    const orders = await Order.find(filter)
      .populate('customer', 'name phone email')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/delivery/orders/:id/accept
// @desc    Accept an assigned order
// @access  Delivery
router.put(
  '/orders/:id/accept',
  [param('id').isMongoId().withMessage('Invalid order ID')],
  handleValidation,
  async (req, res, next) => {
    try {
      const order = await Order.findOne({
        _id: req.params.id,
        assignedDeliveryPerson: req.user._id,
      });

      if (!order) {
        return res.status(404).json({ message: 'Assigned order not found' });
      }

      if (['Delivered', 'Cancelled'].includes(order.orderStatus)) {
        return res.status(400).json({
          message: `Cannot accept an order with status "${order.orderStatus}"`,
        });
      }

      order.deliveryAccepted = true;
      await order.save();

      const populated = await Order.findById(order._id).populate(
        'customer',
        'name phone email'
      );
      res.json(populated);
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/delivery/orders/:id/status
// @desc    Update delivery status (Assigned, Out for Delivery, Delivered)
// @access  Delivery
router.put(
  '/orders/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid order ID'),
    body('orderStatus')
      .isIn(['Assigned', 'Out for Delivery', 'Delivered'])
      .withMessage('Delivery status must be Assigned, Out for Delivery, or Delivered'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const order = await Order.findOne({
        _id: req.params.id,
        assignedDeliveryPerson: req.user._id,
      });

      if (!order) {
        return res.status(404).json({ message: 'Assigned order not found' });
      }

      if (order.orderStatus === 'Cancelled') {
        return res.status(400).json({ message: 'Cannot update a cancelled order' });
      }

      order.orderStatus = req.body.orderStatus;
      if (req.body.orderStatus === 'Out for Delivery' || req.body.orderStatus === 'Delivered') {
        order.deliveryAccepted = true;
      }
      if (req.body.orderStatus === 'Delivered') {
        order.paymentStatus = 'Paid';
      }

      await order.save();

      const populated = await Order.findById(order._id).populate(
        'customer',
        'name phone email'
      );
      res.json(populated);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
