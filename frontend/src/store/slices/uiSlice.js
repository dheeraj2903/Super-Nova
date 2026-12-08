import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    isCartOpen: false,
    isAIBuddyOpen: false,
    toast: null,
  },
  reducers: {
    // Cart drawer visibility
    openCart(state) {
      state.isCartOpen = true;
    },
    closeCart(state) {
      state.isCartOpen = false;
    },

    // AI-Buddy drawer visibility
    openAIBuddy(state) {
      state.isAIBuddyOpen = true;
    },
    closeAIBuddy(state) {
      state.isAIBuddyOpen = false;
    },

    // Global toast notification (always replaces any existing toast)
    showToast(state, action) {
      const payload = action.payload;
      state.toast =
        typeof payload === 'string'
          ? { message: payload, _id: Date.now() }
          : { ...payload, _id: Date.now() };
    },
    hideToast(state) {
      state.toast = null;
    },
  },
});

export const {
  openCart,
  closeCart,
  openAIBuddy,
  closeAIBuddy,
  showToast,
  hideToast,
} = uiSlice.actions;

export default uiSlice.reducer;
