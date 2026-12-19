const express = require('express');
const { body, param } = require('express-validator');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { protect, authorize } = require('../middleware/auth');
const handleValidation = require('../middleware/validate');

const router = express.Router();

// @route   GET /api/categories
// @desc    Get all categories
// @access  Public
router.get('/', async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/categories
// @desc    Create a category
// @access  Admin
router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Category name is required'),
    body('description').optional().trim(),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, description = '' } = req.body;
      const existing = await Category.findOne({
        name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      });
      if (existing) {
        return res.status(409).json({ message: 'Category already exists' });
      }

      const category = await Category.create({ name, description });
      res.status(201).json(category);
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/categories/:id
// @desc    Update a category
// @access  Admin
router.put(
  '/:id',
  protect,
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid category ID'),
    body('name').trim().notEmpty().withMessage('Category name is required'),
    body('description').optional().trim(),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, description = '' } = req.body;
      const category = await Category.findById(req.params.id);
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }

      const duplicate = await Category.findOne({
        _id: { $ne: req.params.id },
        name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      });
      if (duplicate) {
        return res.status(409).json({ message: 'Another category with this name already exists' });
      }

      category.name = name;
      category.description = description;
      await category.save();

      res.json(category);
    } catch (error) {
      next(error);
    }
  }
);

// @route   DELETE /api/categories/:id
// @desc    Delete a category
// @access  Admin
router.delete(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid category ID')],
  handleValidation,
  async (req, res, next) => {
    try {
      const productCount = await Product.countDocuments({ category: req.params.id });
      if (productCount > 0) {
        return res.status(400).json({
          message: `Cannot delete category because ${productCount} product(s) are assigned to it`,
        });
      }

      const category = await Category.findByIdAndDelete(req.params.id);
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }

      res.json({ message: 'Category deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
