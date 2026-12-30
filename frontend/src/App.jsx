import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Navbar from './components/Navbar/Navbar';
import Hero from './components/Hero/Hero';
import CategoryStrip from './components/CategoryStrip/CategoryStrip';
import ProductGrid from './components/ProductGrid/ProductGrid';
import TrustStrip from './components/TrustStrip/TrustStrip';
import Footer from './components/Footer/Footer';
import AIFloatingTrigger from './components/AIFloatingTrigger/AIFloatingTrigger';
import Toast from './components/Toast/Toast';
import SVGDefs from './components/SVGDefs';
import {
  addToCartAsync,
  hydrateCart,
  restoreGuestCart,
} from './store/slices/cartSlice';
import {
  openCart,
  closeCart,
  openAIBuddy,
  closeAIBuddy,
  showToast,
  hideToast,
} from './store/slices/uiSlice';
import { GLOBAL_SKELETON_MS } from './constants/ui';
import { navigate } from './utils/navigation';
import './styles/global.scss';
import './index.scss';

// Lazy-loaded secondary routes and drawers for faster initial storefront bundle load
const CartDrawer = lazy(() => import('./components/CartDrawer/CartDrawer'));
const AIBuddyDrawer = lazy(() => import('./components/AIBuddyDrawer/AIBuddyDrawer'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Deals = lazy(() => import('./pages/Deals'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const SellerLanding = lazy(() => import('./pages/SellerLanding'));
const SellerDashboard = lazy(() => import('./pages/SellerDashboard'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage'));
const DashboardView = lazy(() => import('./pages/DashboardView'));
const Checkout = lazy(() => import('./pages/Checkout'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));

function RouteLoadingFallback() {
  return (
    <div
      style={{
        minHeight: '65vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '80px 20px',
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 24px',
          background: '#FFFFFF',
          border: '1px solid #E6E1D6',
          borderRadius: 9999,
          boxShadow: '0 4px 16px rgba(24, 24, 27, 0.04)',
          color: '#57534E',
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <span
          style={{
            width: 16,
            height: 16,
            border: '2px solid rgba(196, 98, 16, 0.2)',
            borderTopColor: '#C46210',
            borderRadius: '50%',
            display: 'inline-block',
            animation: 'spin 0.75s linear infinite',
          }}
        />
        <span>Loading Supernova Studio...</span>
      </div>
    </div>
  );
}

function AppContent() {
  const dispatch = useDispatch();

  /* ── Global UI state ── */
  const [currentPath, setCurrentPath] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname || '/';
    }
    return '/';
  });
  const [pageLoading, setPageLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All Categories');
  const [searchQuery, setSearchQuery] = useState('');

  const cartItems = useSelector((state) => state.cart.items);
  const cartOpen = useSelector((state) => state.ui.isCartOpen);
  const buddyOpen = useSelector((state) => state.ui.isAIBuddyOpen);
  const globalToast = useSelector((state) => state.ui.toast);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const authUser = useSelector((state) => state.auth.user);
  const [hasOpenedCart, setHasOpenedCart] = useState(false);
  const [hasOpenedBuddy, setHasOpenedBuddy] = useState(false);
  const wasAuthenticatedRef = useRef(isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(hydrateCart());
    } else if (wasAuthenticatedRef.current) {
      dispatch(restoreGuestCart());
    }
    wasAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated, dispatch]);

  useEffect(() => {
    if (cartOpen) setHasOpenedCart(true);
  }, [cartOpen]);

  useEffect(() => {
    if (buddyOpen) setHasOpenedBuddy(true);
  }, [buddyOpen]);

  const addToCart = useCallback(
    async (product, qty = 1, options = {}) => {
      try {
        await dispatch(addToCartAsync({ product, qty })).unwrap();
        if (!options?.silent) {
          dispatch(
            showToast({
              product,
              title: product.title,
              subtext: 'Added to your bag',
            })
          );
        }
      } catch (errMsg) {
        if (!options?.silent) {
          dispatch(
            showToast({
              title: typeof errMsg === 'string' ? errMsg : 'Could not add item to bag',
            })
          );
        }
      }
    },
    [dispatch]
  );

  const handleBuyNow = useCallback(
    (product, qty = 1) => {
      addToCart(product, qty);
      dispatch(openCart());
    },
    [addToCart, dispatch]
  );

  const proceedToCheckout = useCallback(() => {
    dispatch(closeCart());
    if (isAuthenticated) {
      navigate('/checkout');
    } else {
      navigate('/login?redirect=/checkout');
    }
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    if (currentPath === '/cart') {
      dispatch(openCart());
    } else {
      dispatch(closeCart());
    }
    dispatch(closeAIBuddy());
  }, [currentPath, dispatch]);

  useEffect(() => {
    const handleOpenCart = () => dispatch(openCart());
    window.addEventListener('supernova:open-cart', handleOpenCart);
    return () => window.removeEventListener('supernova:open-cart', handleOpenCart);
  }, [dispatch]);

  useEffect(() => {
    const timer = setTimeout(() => setPageLoading(false), GLOBAL_SKELETON_MS);
    return () => clearTimeout(timer);
  }, []);

  // Subtle IntersectionObserver scroll-reveal for below-the-fold sections
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px -20px 0px',
      }
    );

    const elements = document.querySelectorAll('.scroll-reveal');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [currentPath, pageLoading]);

  // Listen to popstate (back/forward navigation)
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  // Client-side link navigation interceptor
  useEffect(() => {
    const handleLinkClick = (e) => {
      const anchor = e.target.closest('a');
      if (
        anchor &&
        anchor.href &&
        anchor.target !== '_blank' &&
        anchor.origin === window.location.origin &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey &&
        !e.defaultPrevented
      ) {
        const url = new URL(anchor.href);
        e.preventDefault();
        dispatch(closeCart());
        window.history.pushState({}, '', url.pathname + url.search + url.hash);
        setCurrentPath(url.pathname);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    document.addEventListener('click', handleLinkClick);
    return () => document.removeEventListener('click', handleLinkClick);
  }, [dispatch]);

  // Left-edge horizontal swipe-back gesture for mobile/touchscreens
  useEffect(() => {
    let startX = null;
    let startY = null;

    const isHorizontallyScrollable = (target) => {
      let el = target instanceof Element ? target : null;
      while (el && el !== document.body && el !== document.documentElement) {
        const style = window.getComputedStyle(el);
        const canScrollX =
          (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
          el.scrollWidth > el.clientWidth;
        if (canScrollX || el.tagName === 'TABLE') {
          return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const handleTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (touch.clientX <= 28 && !isHorizontallyScrollable(e.target)) {
        startX = touch.clientX;
        startY = touch.clientY;
      } else {
        startX = null;
        startY = null;
      }
    };

    const handleTouchEnd = (e) => {
      if (startX === null || startY === null || e.changedTouches.length === 0) return;
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = Math.abs(touch.clientY - startY);
      startX = null;
      startY = null;

      if (deltaX > 70 && deltaY < 45 && window.history.length > 1) {
        window.history.back();
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  /* ── Category selection from strip ── */
  const handleCategorySelect = useCallback((cat) => {
    setActiveCategory(cat);
    const el = document.getElementById('shop-grid');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const isAuthPage = currentPath === '/login' || currentPath === '/signup';
  const isForgotPasswordPage = currentPath === '/forgot-password';
  const isSellPage = currentPath === '/sell';
  const isSellerDashboard = currentPath.startsWith('/seller');
  const isAdminDashboard = currentPath.startsWith('/admin');

  if (isAuthPage) {
    return (
      <>
        <SVGDefs />
        <Suspense fallback={<RouteLoadingFallback />}>
          <AuthPage initialMode={currentPath === '/login' ? 'login' : 'signup'} />
        </Suspense>
      </>
    );
  }

  if (isForgotPasswordPage) {
    return (
      <>
        <SVGDefs />
        <Suspense fallback={<RouteLoadingFallback />}>
          <ForgotPassword />
        </Suspense>
        {globalToast && (
          <Toast
            message={globalToast}
            onClose={() => dispatch(hideToast())}
            onOpenCart={() => dispatch(openCart())}
          />
        )}
      </>
    );
  }

  if (isSellPage) {
    return (
      <>
        <SVGDefs />
        <Suspense fallback={<RouteLoadingFallback />}>
          <SellerLanding />
        </Suspense>
      </>
    );
  }

  if (isSellerDashboard) {
    return (
      <>
        <SVGDefs />
        <Suspense fallback={<RouteLoadingFallback />}>
          <SellerDashboard />
        </Suspense>
      </>
    );
  }

  if (isAdminDashboard) {
    if (!isAuthenticated || authUser?.role !== 'admin') {
      navigate('/');
      return null;
    }
    return (
      <>
        <SVGDefs />
        <Suspense fallback={<RouteLoadingFallback />}>
          <AdminDashboard />
        </Suspense>
      </>
    );
  }

  return (
    <>
      <SVGDefs />

      <Navbar
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
      />

      {currentPath.startsWith('/checkout') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Checkout />
          </Suspense>
        </main>
      ) : currentPath === '/orders' || currentPath === '/orders/' ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <OrdersPage />
          </Suspense>
        </main>
      ) : currentPath.startsWith('/orders/') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <OrderDetailPage />
          </Suspense>
        </main>
      ) : currentPath.startsWith('/profile') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <ProfilePage />
          </Suspense>
        </main>
      ) : currentPath.startsWith('/addresses') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <DashboardView type="addresses" />
          </Suspense>
        </main>
      ) : currentPath.startsWith('/wishlist') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <DashboardView type="wishlist" />
          </Suspense>
        </main>
      ) : currentPath.startsWith('/product/') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <ProductDetail
              onAddToCart={addToCart}
              onBuyNow={handleBuyNow}
            />
          </Suspense>
        </main>
      ) : currentPath.startsWith('/deals') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Deals
              onAddToCart={addToCart}
            />
          </Suspense>
        </main>
      ) : currentPath.startsWith('/products') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <ProductsPage
              searchQuery={searchQuery}
              onAddToCart={addToCart}
              onBuddyClick={() => dispatch(openAIBuddy())}
            />
          </Suspense>
        </main>
      ) : currentPath === '/' || currentPath === '/cart' ? (
        <main style={{ width: '100%', margin: '0 auto', padding: '24px 0 0' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px, 3vw, 32px)', boxSizing: 'border-box' }}>
            <Hero loading={pageLoading} onBuddyClick={() => dispatch(openAIBuddy())} />

            <div className="scroll-reveal">
              <CategoryStrip
                loading={pageLoading}
                activeCategory={activeCategory}
                onSelect={handleCategorySelect}
              />
            </div>

            <div className="scroll-reveal">
              <ProductGrid
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
                searchQuery={searchQuery}
                onAddToCart={addToCart}
                onBuddyClick={() => dispatch(openAIBuddy())}
              />
            </div>

            <div className="scroll-reveal">
              <TrustStrip />
            </div>
          </div>
        </main>
      ) : (
        <main style={{ minHeight: '65vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
          <div style={{ textAlign: 'center', maxWidth: 420, background: '#FFFFFF', border: '1px solid #E7E3DC', borderRadius: 16, padding: '32px 24px' }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#71717A', marginBottom: 8 }}>404</div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em', color: 'var(--text-primary)', margin: '0 0 8px' }}>
              Page not found
            </h1>
            <p style={{ fontSize: 13.5, color: '#57534E', margin: '0 0 20px', lineHeight: 1.5 }}>
              The page you are looking for doesn&apos;t exist or has been moved.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{
                background: 'var(--accent-primary)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 10,
                padding: '10px 22px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Back to Home
            </button>
          </div>
        </main>
      )}

      <div className="scroll-reveal">
        <Footer />
      </div>

      {hasOpenedCart && (
        <Suspense fallback={null}>
          <CartDrawer
            items={cartItems}
            onCheckout={proceedToCheckout}
          />
        </Suspense>
      )}

      {hasOpenedBuddy && (
        <Suspense fallback={null}>
          <AIBuddyDrawer
            onAddToCart={addToCart}
          />
        </Suspense>
      )}

      {/* Floating AI-Buddy trigger: hidden when either drawer is open */}
      {!buddyOpen && !cartOpen && (
        <AIFloatingTrigger
          isOpen={buddyOpen}
          isCartOpen={cartOpen}
          onClick={() => dispatch(openAIBuddy())}
        />
      )}

      {globalToast && (
        <Toast
          message={globalToast}
          onClose={() => dispatch(hideToast())}
          onOpenCart={() => dispatch(openCart())}
        />
      )}
    </>
  );
}

export default function App() {
  return <AppContent />;
}
