const express = require("express");
const validators = require("../middlewares/validator.middleware");
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth.middleware")

const router = express.Router();

//POST /api/auth/register
router.post("/register", validators.registerUserValidations, authController.registerUser);

//POST /api/auth/login
router.post("/login", validators.loginUserValidations, authController.loginUser);

//POST /api/auth/google
router.post("/google", validators.googleAuthValidations, authController.googleAuth);

//POST /api/auth/forgot-password
router.post("/forgot-password", validators.forgotPasswordValidations, authController.forgotPassword);

//POST /api/auth/reset-password
router.post("/reset-password", validators.resetPasswordValidations, authController.resetPassword);

//GET /api/auth/me
router.get('/me',authMiddleware.authMiddleware, authController.getCurrentUser);

//PATCH /api/auth/profile
router.patch('/profile', authMiddleware.authMiddleware, validators.updateProfileValidations, authController.updateProfile);

//POST /api/auth/wishlist/toggle
router.post('/wishlist/toggle', authMiddleware.authMiddleware, validators.toggleWishlistValidations, authController.toggleWishlist);

//GET /api/auth/logout
router.get("/logout", authController.logoutUser);

//GET /api/auth/users/me/addresses
router.get('/users/me/addresses', authMiddleware.authMiddleware, authController.getUserAddresses)

//POST /api/auth/users/me/addresses
router.post('/users/me/addresses', authMiddleware.authMiddleware, validators.addUserAddressValidations, authController.addUserAddress)

//PATCH /api/auth/users/me/addresses/:addressId
router.patch('/users/me/addresses/:addressId', authMiddleware.authMiddleware, validators.updateUserAddressValidations, authController.updateUserAddress)

//DELETE /api/auth/users/me/addresses
router.delete('/users/me/addresses/:addressId', authMiddleware.authMiddleware, authController.deleteUserAddress)

module.exports = router