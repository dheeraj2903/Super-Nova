import axios from 'axios';

const MONGO_ID_REGEX = /^[a-f\d]{24}$/i;

export function isValidMongoId(id) {
  return typeof id === 'string' && MONGO_ID_REGEX.test(id.trim());
}

const cartApi = axios.create({
  baseURL: import.meta.env.VITE_CART_API_URL || 'http://localhost:3002/api/cart',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 5000,
});

export function fetchCartApi() {
  return cartApi.get('/');
}

export function addCartItemApi(productId, qty = 1) {
  const id = String(productId || '').trim();
  const quantity = Math.max(1, Math.floor(Number(qty) || 1));
  if (!isValidMongoId(id)) {
    return Promise.reject(new Error('Invalid Product ID format'));
  }
  return cartApi.post('/items', { productId: id, qty: quantity });
}

export function updateCartItemApi(productId, qty) {
  const id = String(productId || '').trim();
  const quantity = Math.floor(Number(qty) || 0);
  if (!isValidMongoId(id)) {
    return Promise.reject(new Error('Invalid Product ID format'));
  }
  if (quantity <= 0) {
    return cartApi.delete(`/items/${id}`);
  }
  return cartApi.patch(`/items/${id}`, { qty: quantity });
}

export function removeCartItemApi(productId) {
  const id = String(productId || '').trim();
  if (!isValidMongoId(id)) {
    return Promise.reject(new Error('Invalid Product ID format'));
  }
  return cartApi.delete(`/items/${id}`);
}

export function clearCartApi() {
  return cartApi.delete('/');
}

export default cartApi;
