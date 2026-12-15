const { body, validationResult } = require("express-validator")

const responseWithValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const createOrderValidation = [
  body('shippingAddress.street')
    .isString()
    .withMessage('Street must be a string')
    .notEmpty()
    .withMessage("Street is required"),
  body('shippingAddress.city')
    .isString()
    .withMessage('City must be a string')
    .notEmpty()
    .withMessage("City is required"),
  body('shippingAddress.state')
    .isString()
    .withMessage('State must be a string')
    .notEmpty()
    .withMessage("State is required"),
  body('shippingAddress.zip')
    .custom((value, { req }) => {
      const code = value ?? req.body?.shippingAddress?.pincode;
      if (typeof code !== 'string' || !code.trim()) {
        throw new Error('zip or pincode is required');
      }
      return true;
    }),
  body('shippingAddress.country')
    .isString()
    .withMessage('Country must be a string')
    .notEmpty()
    .withMessage("Country is required"),
    responseWithValidationErrors
]

const updateAddressValidation = [
  body('shippingAddress.street')
    .isString()
    .withMessage('Street must be a string')
    .notEmpty()
    .withMessage('Street cannot be empty'),
  body('shippingAddress.city')
    .isString()
    .withMessage('City must be a string')
    .notEmpty()
    .withMessage('City cannot be empty'),
  body('shippingAddress.state')
    .isString()
    .withMessage('State must be a string')
    .notEmpty()
    .withMessage('State cannot be empty'),
  body('shippingAddress.pincode')
    .custom((value, { req }) => {
      const code = value ?? req.body?.shippingAddress?.zip;
      if (typeof code !== 'string' || !code.trim()) {
        throw new Error('Pincode or zip is required');
      }
      if (!/^\d{6,}$/.test(code)) {
        throw new Error('Pincode must be at least 6 digits');
      }
      return true;
    }),
  body('shippingAddress.country')
    .isString()
    .withMessage('Country must be a string')
    .notEmpty()
    .withMessage('Country cannot be empty'),
  responseWithValidationErrors
]

module.exports = { createOrderValidation, updateAddressValidation }