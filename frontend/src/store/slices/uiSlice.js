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

    // Global toast notification
    showToast(state, action) {
      state.toast = action.payload;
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
