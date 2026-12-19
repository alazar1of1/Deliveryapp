const express = require('express');
const { body, param } = require('express-validator');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { protect, authorize } = require('../middleware/auth');
const handleValidation = require('../middleware/validate');

const router = express.Router();

// All admin routes require authenticated admin user
router.use(protect, authorize('admin'));

// @route   GET /api/admin/stats
// @desc    Get dashboard summary counts
// @access  Admin
router.get('/stats', async (_req, res, next) => {
  try {
    const [totalCustomers, totalProducts, totalOrders, pendingOrders] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ orderStatus: 'Pending' }),
    ]);

    res.json({
      totalCustomers,
      totalProducts,
      totalOrders,
      pendingOrders,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/admin/delivery-staff
// @desc    List all delivery personnel accounts
// @access  Admin
router.get('/delivery-staff', async (_req, res, next) => {
  try {
    const staff = await User.find({ role: 'delivery' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(staff);
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/admin/delivery-staff
// @desc    Create a new delivery person account
// @access  Admin
router.post(
  '/delivery-staff',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, email, phone, password } = req.body;
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(409).json({ message: 'Email is already registered' });
      }

      const staff = await User.create({
        name,
        email: email.toLowerCase(),
        phone,
        password,
        role: 'delivery',
      });

      res.status(201).json({
        _id: staff._id,
        name: staff.name,
        email: staff.email,
        phone: staff.phone,
        role: staff.role,
        createdAt: staff.createdAt,
      });
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/admin/delivery-staff/:id
// @desc    Update delivery personnel information
// @access  Admin
router.put(
  '/delivery-staff/:id',
  [
    param('id').isMongoId().withMessage('Invalid delivery staff ID'),
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('password')
      .optional({ values: 'falsy' })
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const staff = await User.findOne({ _id: req.params.id, role: 'delivery' });
      if (!staff) {
        return res.status(404).json({ message: 'Delivery person not found' });
      }

      const emailConflict = await User.findOne({
        _id: { $ne: req.params.id },
        email: req.body.email.toLowerCase(),
      });
      if (emailConflict) {
        return res.status(409).json({ message: 'Another user already uses this email' });
      }

      staff.name = req.body.name;
      staff.email = req.body.email.toLowerCase();
      staff.phone = req.body.phone;
      if (req.body.password) {
        staff.password = req.body.password;
      }

      await staff.save();

      res.json({
        _id: staff._id,
        name: staff.name,
        email: staff.email,
        phone: staff.phone,
        role: staff.role,
        createdAt: staff.createdAt,
      });
    } catch (error) {
      next(error);
    }
  }
);

// @route   DELETE /api/admin/delivery-staff/:id
// @desc    Delete delivery personnel account
// @access  Admin
router.delete(
  '/delivery-staff/:id',
  [param('id').isMongoId().withMessage('Invalid delivery staff ID')],
  handleValidation,
  async (req, res, next) => {
    try {
      const activeOrders = await Order.countDocuments({
        assignedDeliveryPerson: req.params.id,
        orderStatus: { $in: ['Assigned', 'Out for Delivery'] },
      });

      if (activeOrders > 0) {
        return res.status(400).json({
          message: `Cannot delete delivery person with ${activeOrders} active order(s)`,
        });
      }

      const deleted = await User.findOneAndDelete({
        _id: req.params.id,
        role: 'delivery',
      });
      if (!deleted) {
        return res.status(404).json({ message: 'Delivery person not found' });
      }

      res.json({ message: 'Delivery person deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
