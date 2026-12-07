import { createSlice } from '@reduxjs/toolkit';

const AUTH_STORAGE_KEY = 'supernova_auth_user';

// Instant demo accounts for quick testing & storefront preview
export const DEMO_ACCOUNTS = {
  user: {
    id: 'demo-user-001',
    username: 'elena_rostova',
    email: 'elena.rostova@supernova.design',
    fullName: { firstName: 'Elena', lastName: 'Rostova' },
    role: 'user',
    addresses: [
      {
        _id: 'addr-1',
        street: '42 Avenue Montaigne',
        city: 'Paris',
        state: 'Île-de-France',
        zip: '75008',
        country: 'France',
        isDefault: true,
      },
    ],
  },
  seller: {
    id: 'demo-seller-001',
    username: 'supernova_atelier',
    email: 'atelier@supernova.design',
    fullName: { firstName: 'Supernova', lastName: 'Atelier Studio' },
    role: 'seller',
    addresses: [
      {
        _id: 'addr-2',
        street: '18 Savile Row',
        city: 'London',
        state: 'Greater London',
        zip: 'W1S 3PW',
        country: 'United Kingdom',
        isDefault: true,
      },
    ],
  },
  admin: {
    id: 'demo-admin-001',
    username: 'platform_admin',
    email: 'admin@supernova.design',
    fullName: { firstName: 'Platform', lastName: 'Admin' },
    role: 'admin',
    addresses: [],
  },
};

// Helper to resolve post-login destination based on user role or ?redirect=
export function getRedirectPath(role) {
  if (role === 'seller') return '/seller/dashboard';
  if (role === 'admin') return '/admin/dashboard';
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');
    if (redirect && redirect.startsWith('/')) {
      return redirect;
    }
  }
  return '/';
}

// Read saved user from localStorage on initial load
function loadStoredUser() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const initialUser = loadStoredUser();

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: initialUser,
    isAuthenticated: Boolean(initialUser),
  },
  reducers: {
    // Save logged-in user to Redux state and localStorage
    loginSuccess(state, action) {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
      try {
        if (action.payload) {
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(action.payload));
        } else {
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
    },

    // Clear user session from Redux state and localStorage
    logout(state) {
      state.user = null;
      state.isAuthenticated = false;
      try {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        localStorage.removeItem('token');
        localStorage.removeItem('supernova_token');
      } catch {
        // Ignore storage errors
      }
    },

    // Merge profile or address updates into the active user and persist
    updateProfile(state, action) {
      const updates = action.payload || {};
      const prev = state.user || {};
      const updatedUser = {
        ...prev,
        ...updates,
        fullName: updates.fullName
          ? { ...(prev.fullName || {}), ...updates.fullName }
          : prev.fullName,
      };
      state.user = updatedUser;
      state.isAuthenticated = Boolean(updatedUser);
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
      } catch {
        // Ignore storage errors
      }
    },
  },
});

export const { loginSuccess, logout, updateProfile } = authSlice.actions;
export default authSlice.reducer;
