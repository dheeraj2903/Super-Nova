 const express = require('express');
 const createAuthMiddleware = require('../middlewares/auth.middleware');
 const cartController = require("../controllers/cart.controller");
 const validation = require("../middlewares/validation.middleware")

 const router = express.Router();

 router.get('/', createAuthMiddleware([ 'user' ]), cartController.getCart);

 router.post('/items', createAuthMiddleware([ "user" ]), validation.validateAddItemToCart, cartController.addItemToCart);

 router.patch('/items/:productId', createAuthMiddleware([ 'user' ]), validation.validateUpdateCartItem, cartController.updateItemQuantity);

 router.delete('/items/:productId', createAuthMiddleware([ 'user' ]), validation.validateProductIdParam, cartController.removeItemFromCart);

 router.delete('/', createAuthMiddleware([ 'user' ]), cartController.clearCart);

 module.exports = router;