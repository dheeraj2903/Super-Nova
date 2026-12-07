import { createSlice } from '@reduxjs/toolkit';

const CART_STORAGE_KEY = 'supernova_cart';

// Read saved cart items from localStorage on initial load
function loadStoredCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Persist cart items to localStorage
function saveCartToStorage(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: loadStoredCart(),
  },
  reducers: {
    // Add a product (or increment its quantity if already in the cart)
    // Accepts either `product` directly or `{ product, qty }`
    addToCart(state, action) {
      const payload = action.payload || {};
      const product = payload.product ? payload.product : payload;
      const qtyToAdd = payload.qty ?? 1;

      if (!product?._id) return;

      const existing = state.items.find((item) => item._id === product._id);
      if (existing) {
        existing.qty = (existing.qty || 1) + qtyToAdd;
      } else {
        state.items.push({ ...product, qty: qtyToAdd });
      }
      saveCartToStorage(state.items);
    },

    // Remove an item completely by productId
    removeFromCart(state, action) {
      const productId = action.payload;
      state.items = state.items.filter((item) => item._id !== productId);
      saveCartToStorage(state.items);
    },

    // Update item quantity using `{ productId, delta }` or `{ productId, qty }`
    updateQuantity(state, action) {
      const { productId, delta, qty } = action.payload || {};
      const item = state.items.find((i) => i._id === productId);
      if (!item) return;

      const nextQty = typeof delta === 'number' ? (item.qty || 1) + delta : qty;
      if (nextQty <= 0) {
        state.items = state.items.filter((i) => i._id !== productId);
      } else {
        item.qty = nextQty;
      }
      saveCartToStorage(state.items);
    },

    // Empty the cart and remove saved cart data from localStorage
    clearCart(state) {
      state.items = [];
      try {
        localStorage.removeItem(CART_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    },
  },
});

export const { addToCart, removeFromCart, updateQuantity, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
