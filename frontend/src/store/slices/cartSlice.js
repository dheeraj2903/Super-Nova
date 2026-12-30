import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import productApi from '../../api/productApi';
import {
  isValidMongoId,
  fetchCartApi,
  addCartItemApi,
  updateCartItemApi,
  removeCartItemApi,
  clearCartApi,
} from '../../api/cartApi';

const CART_STORAGE_KEY = 'supernova_cart';

// Read saved cart items from localStorage on initial load
function loadStoredCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Persist cart items to localStorage (guest mode)
function saveCartToStorage(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

function extractApiError(err, fallback = 'Unable to update cart') {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.errors?.[0]?.msg ||
    err?.message ||
    fallback
  );
}

export function normalizeCartProduct(raw, fallback = {}, qty = 1) {
  const source = raw || {};
  const id = String(source._id || fallback._id || fallback.productId || '');

  const baseAmount =
    typeof source.price === 'object' && source.price !== null
      ? Number(source.price.amount ?? 0)
      : Number(source.price ?? fallback.price ?? 0);

  const rawDiscount =
    source.discountPrice !== undefined && source.discountPrice !== null
      ? Number(source.discountPrice)
      : fallback.discountPrice !== undefined && fallback.discountPrice !== null
      ? Number(fallback.discountPrice)
      : null;

  const hasDiscount =
    rawDiscount !== null && !Number.isNaN(rawDiscount) && rawDiscount > 0 && rawDiscount < baseAmount;
  const sellingPrice = hasDiscount ? rawDiscount : baseAmount;

  const images = Array.isArray(source.images)
    ? source.images.map((img) => (typeof img === 'string' ? img : img?.url)).filter(Boolean)
    : [];
  const image = images[0] || source.image || fallback.image || '';

  return {
    ...fallback,
    ...source,
    _id: id,
    productId: id,
    title: source.title || fallback.title || 'Product',
    category: source.category || fallback.category || '',
    image,
    price: Number.isNaN(sellingPrice) ? 0 : sellingPrice,
    discountPrice: rawDiscount !== null && !Number.isNaN(rawDiscount) ? rawDiscount : null,
    mrp: hasDiscount ? baseAmount : fallback.mrp ?? null,
    stock: typeof source.stock === 'number' ? source.stock : fallback.stock,
    qty: Math.max(1, Number(qty) || 1),
  };
}

async function hydrateServerItems(serverItems = [], existingItems = [], knownProducts = {}, forceFetch = false) {
  const existingMap = new Map(
    (existingItems || []).map((item) => [String(item._id || item.productId), item])
  );

  const entries = (Array.isArray(serverItems) ? serverItems : [])
    .map((entry) => {
      const populated =
        entry?.productId && typeof entry.productId === 'object' ? entry.productId : null;
      const pid = populated
        ? String(populated._id || '')
        : String(entry?.productId || entry?._id || '');
      const qty = Math.max(1, Number(entry?.quantity ?? entry?.qty ?? 1));
      return { pid, qty, populated };
    })
    .filter((e) => Boolean(e.pid));

  const fetchedEntries = await Promise.all(
    entries.map(async ({ pid, qty, populated }) => {
      const existing = existingMap.get(pid) || {};
      const known = knownProducts[pid];

      if (known) {
        return normalizeCartProduct(known, existing, qty);
      }

      if (populated) {
        return normalizeCartProduct(populated, existing, qty);
      }

      const hasCachedDetails =
        !forceFetch &&
        existing.title &&
        typeof existing.price === 'number' &&
        existing.image !== undefined;

      if (hasCachedDetails) {
        return { ...existing, _id: pid, productId: pid, qty };
      }

      if (!isValidMongoId(pid)) {
        return normalizeCartProduct(null, { ...existing, _id: pid, productId: pid }, qty);
      }

      try {
        const res = await productApi.get(`/${pid}`);
        const productData = res?.data?.product || res?.data?.data || res?.data;
        return normalizeCartProduct(productData, { ...existing, _id: pid, productId: pid }, qty);
      } catch {
        return normalizeCartProduct(null, { ...existing, _id: pid, productId: pid }, qty);
      }
    })
  );

  return fetchedEntries;
}

function applyAddToCart(items, product, qtyToAdd = 1) {
  if (!product?._id) return items;
  const normalized = normalizeCartProduct(product, {}, qtyToAdd);
  const next = [...items];
  const existingIndex = next.findIndex((item) => item._id === normalized._id);
  if (existingIndex >= 0) {
    next[existingIndex] = {
      ...next[existingIndex],
      qty: (next[existingIndex].qty || 1) + qtyToAdd,
    };
  } else {
    next.push(normalized);
  }
  return next;
}

function applyUpdateQuantity(items, { productId, delta, qty }) {
  const index = items.findIndex((i) => i._id === productId);
  if (index === -1) return items;
  const current = items[index];
  const nextQty = typeof delta === 'number' ? (current.qty || 1) + delta : qty;
  if (nextQty <= 0) {
    return items.filter((i) => i._id !== productId);
  }
  const next = [...items];
  next[index] = { ...current, qty: nextQty };
  return next;
}

export const hydrateCart = createAsyncThunk(
  'cart/hydrateCart',
  async (_, { getState, rejectWithValue }) => {
    const state = getState();
    const isAuthenticated = Boolean(state.auth?.isAuthenticated);
    if (!isAuthenticated) {
      return { mode: 'guest', items: loadStoredCart() };
    }

    try {
      const res = await fetchCartApi();
      const serverItems = res?.data?.cart?.items || [];
      const hydrated = await hydrateServerItems(
        serverItems,
        state.cart?.items || [],
        {},
        true
      );
      return { mode: 'auth', items: hydrated };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Unable to load your cart'));
    }
  }
);

export const addToCartAsync = createAsyncThunk(
  'cart/addToCartAsync',
  async (payload, { getState, rejectWithValue }) => {
    const normalizedPayload = payload || {};
    const product = normalizedPayload.product ? normalizedPayload.product : normalizedPayload;
    const qtyToAdd = Math.max(1, Math.floor(Number(normalizedPayload.qty ?? 1) || 1));

    if (!product?._id) {
      return rejectWithValue('Invalid product');
    }

    const state = getState();
    const isAuthenticated = Boolean(state.auth?.isAuthenticated);

    if (!isAuthenticated) {
      const nextItems = applyAddToCart(state.cart?.items || [], product, qtyToAdd);
      saveCartToStorage(nextItems);
      return { mode: 'guest', items: nextItems };
    }

    const productId = String(product._id).trim();
    if (!isValidMongoId(productId)) {
      return rejectWithValue('Invalid product ID for synced cart');
    }

    try {
      const res = await addCartItemApi(productId, qtyToAdd);
      const serverItems = res?.data?.cart?.items || [];
      const hydrated = await hydrateServerItems(
        serverItems,
        state.cart?.items || [],
        { [productId]: product },
        false
      );
      return { mode: 'auth', items: hydrated };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Could not add item to cart'));
    }
  }
);

export const updateCartQuantityAsync = createAsyncThunk(
  'cart/updateCartQuantityAsync',
  async ({ productId, delta, qty }, { getState, rejectWithValue }) => {
    const state = getState();
    const items = state.cart?.items || [];
    const current = items.find((i) => i._id === productId);
    if (!current) {
      return { mode: state.auth?.isAuthenticated ? 'auth' : 'guest', items };
    }

    const nextQty = typeof delta === 'number' ? (current.qty || 1) + delta : Number(qty);
    const isAuthenticated = Boolean(state.auth?.isAuthenticated);

    if (!isAuthenticated) {
      const nextItems = applyUpdateQuantity(items, { productId, delta, qty });
      saveCartToStorage(nextItems);
      return { mode: 'guest', items: nextItems };
    }

    const pid = String(productId || '').trim();
    if (!isValidMongoId(pid)) {
      return rejectWithValue('Invalid product ID');
    }

    try {
      const res =
        nextQty <= 0 ? await removeCartItemApi(pid) : await updateCartItemApi(pid, nextQty);
      const serverItems = res?.data?.cart?.items || [];
      const hydrated = await hydrateServerItems(serverItems, items, {}, false);
      return { mode: 'auth', items: hydrated };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Could not update item quantity'));
    }
  }
);

export const removeFromCartAsync = createAsyncThunk(
  'cart/removeFromCartAsync',
  async (productId, { getState, rejectWithValue }) => {
    const state = getState();
    const items = state.cart?.items || [];
    const isAuthenticated = Boolean(state.auth?.isAuthenticated);

    if (!isAuthenticated) {
      const nextItems = items.filter((item) => item._id !== productId);
      saveCartToStorage(nextItems);
      return { mode: 'guest', items: nextItems };
    }

    const pid = String(productId || '').trim();
    if (!isValidMongoId(pid)) {
      return rejectWithValue('Invalid product ID');
    }

    try {
      const res = await removeCartItemApi(pid);
      const serverItems = res?.data?.cart?.items || [];
      const hydrated = await hydrateServerItems(serverItems, items, {}, false);
      return { mode: 'auth', items: hydrated };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Could not remove item from cart'));
    }
  }
);

export const clearCartAsync = createAsyncThunk(
  'cart/clearCartAsync',
  async (_, { getState, rejectWithValue }) => {
    const state = getState();
    const isAuthenticated = Boolean(state.auth?.isAuthenticated);

    if (!isAuthenticated) {
      try {
        localStorage.removeItem(CART_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      return { mode: 'guest', items: [] };
    }

    try {
      await clearCartApi();
      return { mode: 'auth', items: [] };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Could not clear cart'));
    }
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: loadStoredCart(),
    hydrating: false,
    loading: false,
    mutatingIds: {},
    error: null,
  },
  reducers: {
    // Synchronous fallback reducers for guest mode & existing callers
    addToCart(state, action) {
      const payload = action.payload || {};
      const product = payload.product ? payload.product : payload;
      const qtyToAdd = payload.qty ?? 1;
      if (!product?._id) return;
      state.items = applyAddToCart(state.items, product, qtyToAdd);
      saveCartToStorage(state.items);
    },

    removeFromCart(state, action) {
      const productId = action.payload;
      state.items = state.items.filter((item) => item._id !== productId);
      saveCartToStorage(state.items);
    },

    updateQuantity(state, action) {
      const { productId, delta, qty } = action.payload || {};
      state.items = applyUpdateQuantity(state.items, { productId, delta, qty });
      saveCartToStorage(state.items);
    },

    clearCart(state) {
      state.items = [];
      state.error = null;
      try {
        localStorage.removeItem(CART_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    },

    restoreGuestCart(state) {
      state.items = loadStoredCart();
      state.hydrating = false;
      state.loading = false;
      state.mutatingIds = {};
      state.error = null;
    },

    clearCartError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Hydrate cart
      .addCase(hydrateCart.pending, (state) => {
        state.hydrating = true;
        state.error = null;
      })
      .addCase(hydrateCart.fulfilled, (state, action) => {
        state.hydrating = false;
        state.items = action.payload.items;
      })
      .addCase(hydrateCart.rejected, (state, action) => {
        state.hydrating = false;
        state.error = action.payload || 'Unable to load your cart';
      })

      // Add item
      .addCase(addToCartAsync.pending, (state, action) => {
        const product = action.meta.arg?.product || action.meta.arg;
        const pid = product?._id ? String(product._id) : null;
        state.loading = true;
        state.error = null;
        if (pid) state.mutatingIds[pid] = true;
      })
      .addCase(addToCartAsync.fulfilled, (state, action) => {
        const product = action.meta.arg?.product || action.meta.arg;
        const pid = product?._id ? String(product._id) : null;
        state.loading = false;
        if (pid) delete state.mutatingIds[pid];
        state.items = action.payload.items;
      })
      .addCase(addToCartAsync.rejected, (state, action) => {
        const product = action.meta.arg?.product || action.meta.arg;
        const pid = product?._id ? String(product._id) : null;
        state.loading = false;
        if (pid) delete state.mutatingIds[pid];
        state.error = action.payload || 'Could not add item to cart';
      })

      // Update quantity
      .addCase(updateCartQuantityAsync.pending, (state, action) => {
        const pid = action.meta.arg?.productId ? String(action.meta.arg.productId) : null;
        state.error = null;
        if (pid) state.mutatingIds[pid] = true;
      })
      .addCase(updateCartQuantityAsync.fulfilled, (state, action) => {
        const pid = action.meta.arg?.productId ? String(action.meta.arg.productId) : null;
        if (pid) delete state.mutatingIds[pid];
        state.items = action.payload.items;
      })
      .addCase(updateCartQuantityAsync.rejected, (state, action) => {
        const pid = action.meta.arg?.productId ? String(action.meta.arg.productId) : null;
        if (pid) delete state.mutatingIds[pid];
        state.error = action.payload || 'Could not update item quantity';
      })

      // Remove item
      .addCase(removeFromCartAsync.pending, (state, action) => {
        const pid = action.meta.arg ? String(action.meta.arg) : null;
        state.error = null;
        if (pid) state.mutatingIds[pid] = true;
      })
      .addCase(removeFromCartAsync.fulfilled, (state, action) => {
        const pid = action.meta.arg ? String(action.meta.arg) : null;
        if (pid) delete state.mutatingIds[pid];
        state.items = action.payload.items;
      })
      .addCase(removeFromCartAsync.rejected, (state, action) => {
        const pid = action.meta.arg ? String(action.meta.arg) : null;
        if (pid) delete state.mutatingIds[pid];
        state.error = action.payload || 'Could not remove item from cart';
      })

      // Clear cart
      .addCase(clearCartAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(clearCartAsync.fulfilled, (state) => {
        state.loading = false;
        state.items = [];
        state.mutatingIds = {};
      })
      .addCase(clearCartAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Could not clear cart';
      });
  },
});

export const {
  addToCart,
  removeFromCart,
  updateQuantity,
  clearCart,
  restoreGuestCart,
  clearCartError,
} = cartSlice.actions;

export default cartSlice.reducer;
