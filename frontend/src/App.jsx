import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import Navbar from './components/Navbar/Navbar';
import Hero from './components/Hero/Hero';
import CategoryStrip from './components/CategoryStrip/CategoryStrip';
import ProductGrid from './components/ProductGrid/ProductGrid';
import TrustStrip from './components/TrustStrip/TrustStrip';
import Footer from './components/Footer/Footer';
import CartDrawer from './components/CartDrawer/CartDrawer';
import AIBuddyDrawer from './components/AIBuddyDrawer/AIBuddyDrawer';
import AIFloatingTrigger from './components/AIFloatingTrigger/AIFloatingTrigger';
import ProductsPage from './pages/ProductsPage';
import ProductDetail from './pages/ProductDetail';
import Deals from './pages/Deals';
import AuthPage from './pages/AuthPage';
import Toast from './components/Toast/Toast';
import SVGDefs from './components/SVGDefs';
import { AuthProvider } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import { GLOBAL_SKELETON_MS } from './constants/ui';
import { navigate } from './utils/navigation';
import './styles/global.scss';
import './index.scss';

// Lazy-loaded secondary routes for faster initial dev & storefront bundle load
const SellerLanding = lazy(() => import('./pages/SellerLanding'));
const SellerDashboard = lazy(() => import('./pages/SellerDashboard'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage'));
const DashboardView = lazy(() => import('./pages/DashboardView'));
const Checkout = lazy(() => import('./pages/Checkout'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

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
  /* ── Global UI state ── */
  const [currentPath, setCurrentPath] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname || '/';
    }
    return '/';
  });
  const [pageLoading, setPageLoading] = useState(true);
  const [buddyOpen, setBuddyOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All Categories');
  const [searchQuery, setSearchQuery] = useState('');

  const {
    cartItems,
    cartCount,
    cartOpen,
    setCartOpen,
    globalToast,
    hideToast,
    addToCart,
    buyNow: handleBuyNow,
    proceedToCheckout,
  } = useCart();

  useEffect(() => {
    if (currentPath === '/cart') {
      setCartOpen(true);
    }
  }, [currentPath, setCartOpen]);

  useEffect(() => {
    const handleOpenCart = () => setCartOpen(true);
    window.addEventListener('supernova:open-cart', handleOpenCart);
    return () => window.removeEventListener('supernova:open-cart', handleOpenCart);
  }, [setCartOpen]);

  useEffect(() => {
    const timer = setTimeout(() => setPageLoading(false), GLOBAL_SKELETON_MS);
    return () => clearTimeout(timer);
  }, []);

  // Lightweight global smooth-scroll inertia controller (damped lerp on desktop wheel events)
  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let isRunning = false;
    let rafId = null;

    const isScrollableElement = (target) => {
      let el = target;
      while (el && el !== document.body && el !== document.documentElement) {
        if (
          el.getAttribute('role') === 'dialog' ||
          el.getAttribute('aria-modal') === 'true'
        ) {
          return true;
        }
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 2) {
          return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const updateScroll = () => {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      targetY = Math.max(0, Math.min(maxScroll, targetY));
      const diff = targetY - currentY;

      if (Math.abs(diff) > 0.5) {
        currentY += diff * 0.1;
        window.scrollTo({ top: currentY, behavior: 'instant' });
        rafId = requestAnimationFrame(updateScroll);
      } else {
        currentY = targetY;
        window.scrollTo({ top: currentY, behavior: 'instant' });
        isRunning = false;
        rafId = null;
        document.documentElement.style.scrollBehavior = 'smooth';
      }
    };

    const handleWheel = (e) => {
      if (isScrollableElement(e.target) || e.ctrlKey) {
        targetY = window.scrollY;
        currentY = window.scrollY;
        return;
      }

      e.preventDefault();
      document.documentElement.style.scrollBehavior = 'auto';

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      targetY = Math.max(0, Math.min(maxScroll, targetY + e.deltaY));

      if (!isRunning) {
        isRunning = true;
        currentY = window.scrollY;
        rafId = requestAnimationFrame(updateScroll);
      }
    };

    const handleScrollSync = () => {
      if (!isRunning) {
        targetY = window.scrollY;
        currentY = window.scrollY;
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', handleScrollSync, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleScrollSync);
      if (rafId) cancelAnimationFrame(rafId);
      document.documentElement.style.scrollBehavior = 'smooth';
    };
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
        window.history.pushState({}, '', url.pathname + url.search + url.hash);
        setCurrentPath(url.pathname);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    document.addEventListener('click', handleLinkClick);
    return () => document.removeEventListener('click', handleLinkClick);
  }, []);

  /* ── Category selection from strip ── */
  const handleCategorySelect = useCallback((cat) => {
    setActiveCategory(cat);
    const el = document.getElementById('shop-grid');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const isAuthPage = currentPath === '/login' || currentPath === '/signup';
  const isSellPage = currentPath === '/sell';
  const isSellerDashboard = currentPath.startsWith('/seller');
  const isAdminDashboard = currentPath.startsWith('/admin');

  if (isAuthPage) {
    return (
      <>
        <SVGDefs />
        <AuthPage initialMode={currentPath === '/login' ? 'login' : 'signup'} />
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
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
        onBuddyClick={() => setBuddyOpen(true)}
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
          <ProductDetail
            onAddToCart={addToCart}
            onBuyNow={handleBuyNow}
          />
        </main>
      ) : currentPath.startsWith('/deals') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <Deals
            onAddToCart={addToCart}
          />
        </main>
      ) : currentPath.startsWith('/products') ? (
        <main style={{ width: '100%', margin: '0 auto' }}>
          <ProductsPage
            searchQuery={searchQuery}
            onAddToCart={addToCart}
            onBuddyClick={() => setBuddyOpen(true)}
          />
        </main>
      ) : currentPath === '/' || currentPath === '/cart' ? (
        <main style={{ width: '100%', margin: '0 auto', padding: '24px 0 0' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px, 3vw, 32px)', boxSizing: 'border-box' }}>
            <Hero loading={pageLoading} onBuddyClick={() => setBuddyOpen(true)} />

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
                searchQuery={searchQuery}
                onAddToCart={addToCart}
                onBuddyClick={() => setBuddyOpen(true)}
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
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: '#18181B', margin: '0 0 8px' }}>
              Page not found
            </h1>
            <p style={{ fontSize: 13.5, color: '#57534E', margin: '0 0 20px', lineHeight: 1.5 }}>
              The page you are looking for doesn&apos;t exist or has been moved.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{
                background: '#18181B',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 9999,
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

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onCheckout={proceedToCheckout}
      />

      <AIBuddyDrawer
        isOpen={buddyOpen}
        onClose={() => setBuddyOpen(false)}
        onAddToCart={addToCart}
      />

      {/* Floating AI-Buddy trigger: hidden when either drawer is open */}
      {!buddyOpen && !cartOpen && (
        <AIFloatingTrigger
          isOpen={buddyOpen}
          isCartOpen={cartOpen}
          onClick={() => setBuddyOpen(true)}
        />
      )}

      {globalToast && (
        <Toast
          message={globalToast}
          onClose={hideToast}
          onOpenCart={() => setCartOpen(true)}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </AuthProvider>
  );
}
