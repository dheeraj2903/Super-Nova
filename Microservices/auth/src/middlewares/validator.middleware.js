const { body, validationResult } = require("express-validator");

const responseWithValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const registerUserValidations = [
  body("username")
    .isString()
    .withMessage("Username must be a string")
    .isLength({ min: 3 })
    .withMessage("Username must be at least 3 characters long"),

  body("email").isEmail().withMessage("Invalid email address"),

  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),

  body("fullName.firstName")
    .isString()
    .withMessage("First name must be a astring")
    .notEmpty()
    .withMessage("First name is required"),

  body("fullName.lastName")
    .isString()
    .withMessage("Last name must be a string")
    .notEmpty()
    .withMessage("Last name is requiried"),

  body("role")
    .optional()
    .isIn([ 'user', 'seller', 'admin' ])
    .withMessage("Role must be 'user', 'seller', or 'admin'"),
  responseWithValidationErrors,
];

const loginUserValidations = [
  body("email")
    .optional()
    .isEmail()
    .withMessage("Invalid email address"),
  body("username")
    .optional()
    .isString()
    .withMessage("Username must be a string"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),

    (req,res, next) => {
      if(!req.body.email && !req.body.username) {
        return res.status(400).json({ errors: [ { msg: "Either email or username is requred" }] });
      }
      responseWithValidationErrors(req, res, next);
    }
];

const addUserAddressValidations = [
  body('fullName')
    .optional()
    .isString()
    .withMessage('Full name must be a string'),
  body('phone')
    .optional()
    .isString()
    .withMessage('Phone must be a string'),
  body('street')
    .isString()
    .withMessage('Street must be a string')
    .notEmpty()
    .withMessage("Street is required"),
  body('city')
    .isString()
    .withMessage('City must be a string')
    .notEmpty()
    .withMessage("City is required"),
  body('state')
    .isString()
    .withMessage('State must be a string')
    .notEmpty()
    .withMessage("State is required"),
  body('zip')
    .isString()
    .withMessage('zip must be a string')
    .notEmpty()
    .withMessage("zip is required"),
  body('country')
    .isString()
    .withMessage('Country must be a string')
    .notEmpty()
    .withMessage("Country is required"),
  body('isDefault')
    .optional()
    .isBoolean()
    .withMessage("isDefault must be a boolean"),
    responseWithValidationErrors
]

const updateUserAddressValidations = [
  body('fullName')
    .optional()
    .isString()
    .withMessage('Full name must be a string'),
  body('phone')
    .optional()
    .isString()
    .withMessage('Phone must be a string'),
  body('street')
    .optional()
    .isString()
    .withMessage('Street must be a string')
    .notEmpty()
    .withMessage("Street cannot be empty"),
  body('city')
    .optional()
    .isString()
    .withMessage('City must be a string')
    .notEmpty()
    .withMessage("City cannot be empty"),
  body('state')
    .optional()
    .isString()
    .withMessage('State must be a string')
    .notEmpty()
    .withMessage("State cannot be empty"),
  body('zip')
    .optional()
    .isString()
    .withMessage('zip must be a string')
    .notEmpty()
    .withMessage("zip cannot be empty"),
  body('country')
    .optional()
    .isString()
    .withMessage('Country must be a string')
    .notEmpty()
    .withMessage("Country cannot be empty"),
  body('isDefault')
    .optional()
    .isBoolean()
    .withMessage("isDefault must be a boolean"),
  responseWithValidationErrors
];

const googleAuthValidations = [
  body("credential")
    .isString()
    .withMessage("Credential must be a string")
    .notEmpty()
    .withMessage("Google credential is required"),
  responseWithValidationErrors
];

const forgotPasswordValidations = [
  body("email")
    .isEmail()
    .withMessage("Invalid email address"),
  responseWithValidationErrors
];

const resetPasswordValidations = [
  body("email")
    .isEmail()
    .withMessage("Invalid email address"),
  body("otp")
    .isString()
    .withMessage("OTP must be a string")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits"),
  body("newPassword")
    .optional()
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
  body("password")
    .optional()
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
  (req, res, next) => {
    if (!req.body.newPassword && !req.body.password) {
      return res.status(400).json({ errors: [{ msg: "New password is required" }] });
    }
    responseWithValidationErrors(req, res, next);
  }
];

const updateProfileValidations = [
  body("fullName.firstName")
    .optional()
    .isString()
    .withMessage("First name must be a string")
    .notEmpty()
    .withMessage("First name cannot be empty"),
  body("fullName.lastName")
    .optional()
    .isString()
    .withMessage("Last name must be a string")
    .notEmpty()
    .withMessage("Last name cannot be empty"),
  (req, res, next) => {
    if (!req.body.fullName || (!req.body.fullName.firstName && !req.body.fullName.lastName)) {
      return res.status(400).json({ errors: [{ msg: "At least one name field is required" }] });
    }
    responseWithValidationErrors(req, res, next);
  }
];

const toggleWishlistValidations = [
  body("productId")
    .isMongoId()
    .withMessage("Valid productId is required"),
  responseWithValidationErrors
];

module.exports = {
  registerUserValidations,
  loginUserValidations,
  addUserAddressValidations,
  updateUserAddressValidations,
  googleAuthValidations,
  forgotPasswordValidations,
  resetPasswordValidations,
  updateProfileValidations,
  toggleWishlistValidations
};
