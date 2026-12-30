const express = require('express');
const multer = require("multer")
const productController = require("../controllers/product.controller");
const createAuthMiddleware = require('../middlewares/auth.middleware');
const { createProductValidators, addReviewValidators } = require("../validators/product.validators")

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() })

/* POST /api/products */
router.post('/', createAuthMiddleware([ 'admin', 'seller' ]), upload.array('images', 5), createProductValidators, productController.createProduct);

/* GET /api/products */
router.get('/', productController.getProducts);


router.patch('/:id', createAuthMiddleware([ 'seller' ]), productController.updateProduct)

router.delete('/:id', createAuthMiddleware([ 'seller' ]), productController.deleteProduct)

/* GET /api/products/seller */

router.get('/seller', createAuthMiddleware([ 'seller' ]), productController.getProductBySeller)

/* POST /api/products/:id/reviews */
router.post('/:id/reviews', createAuthMiddleware([ 'user', 'seller', 'admin' ]), addReviewValidators, productController.addProductReview);

/* DELETE /api/products/:id/reviews/:reviewId */
router.delete('/:id/reviews/:reviewId', createAuthMiddleware([ 'user', 'seller', 'admin' ]), productController.deleteProductReview);

/* GET /api/products/:id */
router.get('/:id', productController.getProductById);

module.exports = router;