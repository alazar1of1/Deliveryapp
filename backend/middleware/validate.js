const { validationResult } = require('express-validator');

/**
 * Express middleware to return 400 with the first validation error message.
 */
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  next();
};

module.exports = handleValidation;
