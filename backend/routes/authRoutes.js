const express = require('express');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const handleValidation = require('../middleware/validate');

const router = express.Router();

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  authProvider: user.authProvider,
  createdAt: user.createdAt,
});

// @route   POST /api/auth/register
// @desc    Register a new customer account
// @access  Public
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Full name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('phone').optional().trim(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('confirmPassword')
      .optional()
      .custom((value, { req }) => {
        if (value !== req.body.password) {
          throw new Error('Passwords do not match');
        }
        return true;
      }),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, email, phone = '', password } = req.body;

      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists' });
      }

      // Public registration always creates a customer account
      const user = await User.create({
        name,
        email: email.toLowerCase(),
        phone,
        password,
        role: 'customer',
      });

      const token = generateToken(user);
      res.status(201).json({ token, user: sanitizeUser(user) });
    } catch (error) {
      next(error);
    }
  }
);

// @route   POST /api/auth/login
// @desc    Authenticate user (admin, customer, or delivery) & return JWT
// @access  Public
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      if (user.authProvider === 'google' && !user.password) {
        return res.status(401).json({
          message: 'This account uses Google Sign-In. Please continue with Google.',
        });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const token = generateToken(user);
      res.json({ token, user: sanitizeUser(user) });
    } catch (error) {
      next(error);
    }
  }
);

// @route   GET /api/auth/google-config
// @desc    Expose public Google OAuth Client ID if configured
// @access  Public
router.get('/google-config', (_req, res) => {
  res.json({ clientId: process.env.GOOGLE_CLIENT_ID || null });
});

// @route   POST /api/auth/google
// @desc    Register or sign in a customer using a verified Google ID token
// @access  Public
router.post(
  '/google',
  [body('credential').trim().notEmpty().withMessage('Google credential token is required')],
  handleValidation,
  async (req, res, next) => {
    try {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      if (!clientId) {
        return res.status(503).json({
          message: 'Google Sign-In is not configured on the server (missing GOOGLE_CLIENT_ID).',
        });
      }

      const client = new OAuth2Client(clientId);
      let payload;
      try {
        const ticket = await client.verifyIdToken({
          idToken: req.body.credential,
          audience: clientId,
        });
        payload = ticket.getPayload();
      } catch {
        return res.status(401).json({ message: 'Invalid or expired Google token' });
      }

      if (!payload || !payload.email || !payload.email_verified) {
        return res.status(401).json({ message: 'Google account email is not verified' });
      }

      const normalizedEmail = payload.email.toLowerCase();
      let user = await User.findOne({
        $or: [{ googleId: payload.sub }, { email: normalizedEmail }],
      });

      if (!user) {
        user = await User.create({
          name: payload.name || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          phone: '',
          googleId: payload.sub,
          authProvider: 'google',
          role: 'customer',
        });
      } else if (!user.googleId) {
        user.googleId = payload.sub;
        await user.save();
      }

      const token = generateToken(user);
      res.json({ token, user: sanitizeUser(user) });
    } catch (error) {
      next(error);
    }
  }
);

// @route   GET /api/auth/me
// @desc    Get current logged-in user
// @access  Private
router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
