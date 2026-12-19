const express = require('express');
const { body, param } = require('express-validator');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const handleValidation = require('../middleware/validate');

const router = express.Router();

// @route   GET /api/products
// @desc    Get all products with optional search, category, and featured filters
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    const { search, category, featured } = req.query;
    const filter = {};

    if (search && search.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    let query = Product.find(filter)
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    if (featured === 'true') {
      query = query.limit(6);
    }

    const products = await query;
    res.json(products);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/products/:id
// @desc    Get single product details
// @access  Public
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid product ID')],
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id).populate('category', 'name description');
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      res.json(product);
    } catch (error) {
      next(error);
    }
  }
);

// @route   POST /api/products
// @desc    Create a new product (supports image file upload or URL)
// @access  Admin
router.post(
  '/',
  protect,
  authorize('admin'),
  upload.single('image'),
  [
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('description').trim().notEmpty().withMessage('Product description is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    body('category').isMongoId().withMessage('Valid category is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, description, price, stock, category } = req.body;

      const categoryExists = await Category.findById(category);
      if (!categoryExists) {
        return res.status(404).json({ message: 'Selected category does not exist' });
      }

      const imagePath = req.file
        ? `/uploads/${req.file.filename}`
        : (req.body.image || '').trim();

      const product = await Product.create({
        name,
        description,
        price: Number(price),
        stock: Number(stock),
        category,
        image: imagePath,
      });

      const populated = await product.populate('category', 'name');
      res.status(201).json(populated);
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/products/:id
// @desc    Update a product
// @access  Admin
router.put(
  '/:id',
  protect,
  authorize('admin'),
  upload.single('image'),
  [
    param('id').isMongoId().withMessage('Invalid product ID'),
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('description').trim().notEmpty().withMessage('Product description is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    body('category').isMongoId().withMessage('Valid category is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      const categoryExists = await Category.findById(req.body.category);
      if (!categoryExists) {
        return res.status(404).json({ message: 'Selected category does not exist' });
      }

      product.name = req.body.name;
      product.description = req.body.description;
      product.price = Number(req.body.price);
      product.stock = Number(req.body.stock);
      product.category = req.body.category;

      if (req.file) {
        product.image = `/uploads/${req.file.filename}`;
      } else if (typeof req.body.image === 'string' && req.body.image.trim() !== '') {
        product.image = req.body.image.trim();
      }

      await product.save();
      const populated = await product.populate('category', 'name');
      res.json(populated);
    } catch (error) {
      next(error);
    }
  }
);

// @route   DELETE /api/products/:id
// @desc    Delete a product
// @access  Admin
router.delete(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid product ID')],
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.findByIdAndDelete(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      res.json({ message: 'Product deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
