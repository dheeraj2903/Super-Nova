const { tool  } = require("@langchain/core/tools")
const { z } = require('zod');
const axios = require('axios');


const searchProduct = tool(async ({ query, token }) => {
    try {
        const response = await axios.get(
            `${process.env.PRODUCT_SERVICE_URL || 'http://localhost:3001'}/api/products?q=${query}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        return JSON.stringify(response.data);

    } catch (err) {
        return 'Failed to search products';
    }
}, {
    name: 'searchProduct',
    description: 'Search for products based on query',
    schema: z.object({
        query: z.string()
    })
});


 const addProductToCart = tool(async ({ productId, qty=1,  token }) => {
    try {
        const response = await axios.post(`${process.env.CART_SERVICE_URL || 'http://localhost:3002'}/api/cart/items`, {
            productId,
            qty
        }, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })

        return `Added product with id ${productId} (qty: ${qty}) to cart`
    } catch (err) {
        return 'Failed to add product to cart';
    }
 }, {
    name: 'addProductToCart',
    description: 'Add a product to the shopping cart',
    schema: z.object({
        productId: z.string().describe('The id of the product to add to the cart'),
        qty: z.number().describe('The quantity of the produt to add to the cart').default(1)
    })
 })


 module.exports = {
    searchProduct,
    addProductToCart
 }