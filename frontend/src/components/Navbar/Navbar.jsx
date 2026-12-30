import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Search,
  ShoppingBag,
  ChevronDown,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Heart,
  MapPin,
  Store,
  LogOut,
  X,
  User,
} from 'lucide-react';
import BrandLogo from '../BrandLogo';
import { categories } from '../../data/mockProducts';
import { useDebounce } from '../../hooks/useStorefront';
import { logout } from '../../store/slices/authSlice';
import { openCart, openAIBuddy } from '../../store/slices/uiSlice';
import { navigate } from '../../utils/navigation';
import api from '../../api/axios';
import productApi from '../../api/productApi';
import styles from './Navbar.module.scss';

// Hook to sync location pathname strictly across popstate and client-side pushState
function useLocation() {
  const [location, setLocation] = useState(() => ({
    pathname: typeof window !== 'undefined' ? window.location.pathname || '/' : '/',
  }));

  useEffect(() => {
    const handleLocationChange = () => {
      setLocation({
        pathname: window.location.pathname || '/',
      });
    };

    window.addEventListener('popstate', handleLocationChange);

    // Intercept history.pushState & history.replaceState so client-side navigation instantly updates
    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = function (...args) {
      const result = originalPushState.apply(this, args);
      handleLocationChange();
      return result;
    };

    window.history.replaceState = function (...args) {
      const result = originalReplaceState.apply(this, args);
      handleLocationChange();
      return result;
    };

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
    };
  }, []);

  return location;
}

export default function Navbar({ onSearch }) {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const user = useSelector((state) => state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);
  const cartCount = cartItems.reduce((sum, item) => sum + (item.qty || 1), 0);

  const handleCartClick = () => dispatch(openCart());
  const handleBuddyClick = () => dispatch(openAIBuddy());
  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
    api.get('/logout').catch(() => {});
  };
  const [searchFocused, setSearchFocused] = useState(false);
  const [localQuery, setLocalQuery] = useState('');
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCompactSearch, setIsCompactSearch] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 1100;
    }
    return false;
  });
  const debouncedQuery = useDebounce(localQuery, 280);
  const searchRef = useRef(null);
  const accountRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const navTrackRef = useRef(null);
  const homeRef = useRef(null);
  const productsRef = useRef(null);
  const dealsRef = useRef(null);

  // 100% route-locked active tab determination (no local state)
  const isHomeActive = pathname === '/' || pathname === '';
  const isProductsActive = pathname.startsWith('/products');
  const isDealsActive = pathname.startsWith('/deals');

  const [hoveredNav, setHoveredNav] = useState(null);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, opacity: 0 });

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const targetKey =
        hoveredNav ||
        (isHomeActive ? 'home' : isProductsActive ? 'products' : isDealsActive ? 'deals' : null);

      const targetEl =
        targetKey === 'home'
          ? homeRef.current
          : targetKey === 'products'
          ? productsRef.current
          : targetKey === 'deals'
          ? dealsRef.current
          : null;

      if (targetEl && navTrackRef.current) {
        setIndicatorStyle({
          left: targetEl.offsetLeft,
          width: targetEl.offsetWidth,
          opacity: 1,
        });
      } else {
        setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }));
      }
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateIndicator).catch(() => {});
    }
    return () => window.removeEventListener('resize', updateIndicator);
  }, [hoveredNav, isHomeActive, isProductsActive, isDealsActive, pathname]);

  // Responsive placeholder
  useEffect(() => {
    function handleResize() {
      setIsCompactSearch(window.innerWidth < 1100);
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync debounced query upward
  useEffect(() => {
    onSearch(debouncedQuery);
  }, [debouncedQuery, onSearch]);

  // Close on outside click
  useEffect(() => {
    function handleClick(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Escape key
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setAccountOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) {
      setFilteredProducts([]);
      return;
    }

    let cancelled = false;
    productApi
      .get('/', { params: { q, limit: 5 } })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        const normalized = list.map((p) => {
          const baseAmount =
            typeof p.price === 'object' && p.price !== null
              ? Number(p.price.amount ?? 0)
              : Number(p.price ?? 0);
          const hasDiscount =
            p.discountPrice !== undefined &&
            p.discountPrice !== null &&
            Number(p.discountPrice) > 0 &&
            Number(p.discountPrice) < baseAmount;
          return {
            _id: p._id,
            title: p.title,
            image: p.images?.[0]?.url || p.image || '',
            rating: Number(p.ratings?.average ?? p.rating ?? 0).toFixed(1),
            price: hasDiscount ? Number(p.discountPrice) : baseAmount,
          };
        });
        setFilteredProducts(normalized);
      })
      .catch(() => {
        if (!cancelled) setFilteredProducts([]);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const trendingPills = ['Headphones', 'Running Shoes', 'GaN Charger', 'Smart Watch', 'Leather Bag'];

  return (
    <>
      {/* Backdrop when search is focused */}
      {searchFocused && (
        <div
          className={styles.backdrop}
          onClick={() => setSearchFocused(false)}
        />
      )}

      <header className={styles.navbar} ref={mobileMenuRef}>
        <div className={`${styles.inner} container`}>
          {/* ── Left: 2-Line Mobile Menu Toggle + Brand Logo ── */}
          <div className={styles.left}>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X size={20} strokeWidth={2} color="#1C1917" />
              ) : (
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <line x1="3" y1="7" x2="17" y2="7" stroke="#1C1917" strokeWidth="1.9" strokeLinecap="round" />
                  <line x1="3" y1="13" x2="17" y2="13" stroke="#1C1917" strokeWidth="1.9" strokeLinecap="round" />
                </svg>
              )}
            </button>
            <BrandLogo />
          </div>

          {/* ── Center: Search ── */}
          <div
            className={`${styles.searchWrap} ${searchFocused ? styles.searchFocused : ''}`}
            ref={searchRef}
          >
            <Search size={15} strokeWidth={2} className={styles.searchIcon} />
            <input
              type="text"
              placeholder={isCompactSearch ? 'Search...' : 'Search products...'}
              className={styles.searchInput}
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && localQuery.trim()) {
                  setSearchFocused(false);
                  const targetUrl = `/products?q=${encodeURIComponent(localQuery.trim())}`;
                  window.history.pushState({}, '', targetUrl);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              aria-label="Search"
            />
            {localQuery && (
              <button
                className={styles.clearBtn}
                onClick={() => { setLocalQuery(''); onSearch(''); }}
              >
                <X size={13} strokeWidth={2} />
              </button>
            )}

            {/* Search dropdown */}
            {searchFocused && (
              <div className={styles.searchDropdown}>
                {!debouncedQuery.trim() ? (
                  <>
                    <p className={styles.dropLabel}>Popular Categories</p>
                    <div className={styles.categoryPills}>
                      {categories.map((c) => (
                        <a
                          key={c.id}
                          href={`/products?category=${c.id}`}
                          className={styles.catPill}
                          onClick={() => setSearchFocused(false)}
                        >
                          {c.name}
                        </a>
                      ))}
                    </div>
                    <p className={styles.dropLabel} style={{ marginTop: '16px' }}>Trending</p>
                    <div className={styles.trendingPills}>
                      {trendingPills.map((p) => (
                        <button
                          key={p}
                          className={styles.trendPill}
                          onClick={() => {
                            setLocalQuery(p);
                            setSearchFocused(false);
                            const targetUrl = `/products?q=${encodeURIComponent(p)}`;
                            window.history.pushState({}, '', targetUrl);
                            window.dispatchEvent(new PopStateEvent('popstate'));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    {filteredProducts.length > 0 ? (
                      <>
                        <p className={styles.dropLabel}>Products</p>
                        {filteredProducts.map((p) => (
                          <a
                            key={p._id}
                            href={`/product/${p._id}`}
                            className={styles.miniCard}
                            onClick={() => setSearchFocused(false)}
                          >
                            <img src={p.image} alt={p.title} className={styles.miniImg} />
                            <div className={styles.miniInfo}>
                              <span className={styles.miniTitle}>{p.title}</span>
                              <span className={styles.miniMeta}>
                                <span style={{ color: '#F59E0B' }}>★</span> {p.rating} &nbsp;·&nbsp; ₹{p.price.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </a>
                        ))}
                        <a
                          href={`/products?q=${encodeURIComponent(debouncedQuery.trim())}`}
                          className={styles.viewAllSearch}
                          onClick={() => setSearchFocused(false)}
                        >
                          View all results for "{debouncedQuery.trim()}" →
                        </a>
                      </>
                    ) : (
                      <p className={styles.noResults}>No products matched "{debouncedQuery}"</p>
                    )}
                    <button
                      className={styles.aiBuddyBtn}
                      onClick={() => { setSearchFocused(false); handleBuddyClick(); }}
                    >
                      ✦ Ask AI-Buddy about "{debouncedQuery}"
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ── Right: Clean 3 Nav Links + Cart ── */}
          <nav className={styles.right} aria-label="Main navigation">
            <div
              className={styles.navLinksTrack}
              ref={navTrackRef}
              onMouseLeave={() => setHoveredNav(null)}
            >
              <a
                ref={homeRef}
                href="/"
                className={`${styles.navLink} ${isHomeActive ? styles.navLinkActive : ''}`}
                onMouseEnter={() => setHoveredNav('home')}
              >
                Home
              </a>
              <a
                ref={productsRef}
                href="/products"
                className={`${styles.navLink} ${isProductsActive ? styles.navLinkActive : ''}`}
                onMouseEnter={() => setHoveredNav('products')}
              >
                Products
              </a>
              <a
                ref={dealsRef}
                href="/deals"
                className={`${styles.navLink} ${isDealsActive ? styles.navLinkActive : ''}`}
                onMouseEnter={() => setHoveredNav('deals')}
              >
                Deals
              </a>
              <span
                className={styles.navIndicator}
                style={{
                  transform: `translateX(${indicatorStyle.left}px)`,
                  width: `${indicatorStyle.width}px`,
                  opacity: indicatorStyle.opacity,
                }}
                aria-hidden="true"
              />
            </div>

            {/* Clean Icon-Only Cart Trigger with Burnt Bronze Badge */}
            <button
              className={styles.cartIconBtn}
              onClick={handleCartClick}
              aria-label="Open cart"
              title="Cart"
            >
              <ShoppingBag size={19} strokeWidth={2} />
              {cartCount > 0 && <span className={styles.cartBadge}>{cartCount}</span>}
            </button>

            {/* Auth / Account Section */}
            {!user ? (
              <a
                href="/login"
                className={styles.signInPill}
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/login');
                }}
              >
                Sign In
              </a>
            ) : (
              <div className={styles.accountWrap} ref={accountRef}>
                <button
                  type="button"
                  className={`${styles.userAvatarBtn} ${accountOpen ? styles.avatarActive : ''}`}
                  onClick={() => setAccountOpen((o) => !o)}
                  aria-label="Account menu"
                  aria-expanded={accountOpen}
                >
                  <span className={styles.avatarInitial}>
                    {(user.fullName?.firstName || user.username || 'U')[0].toUpperCase()}
                  </span>
                  <ChevronDown
                    size={12}
                    strokeWidth={2.5}
                    className={`${styles.avatarChevron} ${accountOpen ? styles.chevronOpen : ''}`}
                  />
                </button>

                {accountOpen && (
                  <div className={styles.accountDropdown} role="menu">
                    {/* User Full Name, @username & Role Pill */}
                    <div className={styles.accountHeader}>
                      <div className={styles.accountNameRow}>
                        <span className={styles.accountFullName}>
                          {user.fullName
                            ? `${user.fullName.firstName || ''} ${user.fullName.lastName || ''}`.trim() || user.username
                            : user.username || 'User'}
                        </span>
                        <span
                          className={`${styles.roleBadge} ${
                            user.role === 'seller'
                              ? styles.roleSeller
                              : user.role === 'admin'
                              ? styles.roleAdmin
                              : styles.roleCustomer
                          }`}
                        >
                          {user.role === 'seller' ? 'Seller' : user.role === 'admin' ? 'Admin' : 'Customer'}
                        </span>
                      </div>
                      <div className={styles.accountUsername}>@{user.username || 'user'}</div>
                    </div>

                    {/* Role-based Links: Seller */}
                    {user.role === 'seller' && (
                      <div className={styles.dropdownSection}>
                        <span className={styles.sectionLabel}>Storefront</span>
                        <a
                          href="/seller/dashboard"
                          className={styles.accountItem}
                          onClick={(e) => {
                            e.preventDefault();
                            setAccountOpen(false);
                            navigate('/seller/dashboard');
                          }}
                          role="menuitem"
                        >
                          <LayoutDashboard size={14} />
                          <span>Seller Dashboard</span>
                        </a>
                        <a
                          href="/seller/products"
                          className={styles.accountItem}
                          onClick={(e) => {
                            e.preventDefault();
                            setAccountOpen(false);
                            navigate('/seller/products');
                          }}
                          role="menuitem"
                        >
                          <Package size={14} />
                          <span>My Products</span>
                        </a>
                        <a
                          href="/seller/orders"
                          className={styles.accountItem}
                          onClick={(e) => {
                            e.preventDefault();
                            setAccountOpen(false);
                            navigate('/seller/orders');
                          }}
                          role="menuitem"
                        >
                          <ShoppingCart size={14} />
                          <span>Seller Orders</span>
                        </a>
                      </div>
                    )}

                    {/* Role-based Links: Admin */}
                    {user.role === 'admin' && (
                      <div className={styles.dropdownSection}>
                        <span className={styles.sectionLabel}>Administration</span>
                        <a
                          href="/admin/dashboard"
                          className={styles.accountItem}
                          onClick={(e) => {
                            e.preventDefault();
                            setAccountOpen(false);
                            navigate('/admin/dashboard');
                          }}
                          role="menuitem"
                        >
                          <LayoutDashboard size={14} />
                          <span>Admin Dashboard</span>
                        </a>
                      </div>
                    )}

                    {/* Always show for shoppers/users */}
                    <div className={styles.dropdownSection}>
                      <span className={styles.sectionLabel}>Customer Account</span>
                      <a
                        href="/profile"
                        className={styles.accountItem}
                        onClick={(e) => {
                          e.preventDefault();
                          setAccountOpen(false);
                          navigate('/profile');
                        }}
                        role="menuitem"
                      >
                        <User size={14} />
                        <span>My Profile</span>
                      </a>
                      <a
                        href="/orders"
                        className={styles.accountItem}
                        onClick={(e) => {
                          e.preventDefault();
                          setAccountOpen(false);
                          navigate('/orders');
                        }}
                        role="menuitem"
                      >
                        <Package size={14} />
                        <span>My Orders</span>
                      </a>
                      <a
                        href="/addresses"
                        className={styles.accountItem}
                        onClick={(e) => {
                          e.preventDefault();
                          setAccountOpen(false);
                          navigate('/addresses');
                        }}
                        role="menuitem"
                      >
                        <MapPin size={14} />
                        <span>Saved Addresses</span>
                      </a>
                      <a
                        href="/wishlist"
                        className={styles.accountItem}
                        onClick={(e) => {
                          e.preventDefault();
                          setAccountOpen(false);
                          navigate('/wishlist');
                        }}
                        role="menuitem"
                      >
                        <Heart size={14} />
                        <span>Wishlist</span>
                      </a>

                      {user.role !== 'seller' && (
                        <a
                          href="/sell"
                          className={styles.accountItem}
                          style={{ color: '#C46210' }}
                          onClick={(e) => {
                            e.preventDefault();
                            setAccountOpen(false);
                            navigate('/sell');
                          }}
                          role="menuitem"
                        >
                          <Store size={14} />
                          <span style={{ fontWeight: 600 }}>Sell on Supernova</span>
                        </a>
                      )}
                    </div>

                    <div className={styles.dropdownDivider} />

                    <button
                      type="button"
                      className={styles.signOutBtn}
                      onClick={() => {
                        setAccountOpen(false);
                        handleLogout();
                      }}
                      role="menuitem"
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>

        {/* Mobile Dropdown Menu (<= 768px) */}
        {mobileMenuOpen && (
          <nav className={styles.mobileMenuDrawer} aria-label="Mobile navigation">
            {[
              { label: 'Home', href: '/', active: isHomeActive },
              { label: 'Products', href: '/products', active: isProductsActive },
              { label: 'Deals', href: '/deals', active: isDealsActive },
              { label: 'Wishlist', href: '/wishlist', active: pathname.startsWith('/wishlist') },
              { label: 'My Orders', href: '/orders', active: pathname.startsWith('/orders') },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`${styles.mobileDrawerLink} ${item.active ? styles.mobileDrawerLinkActive : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  navigate(item.href);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

      </header>
    </>
  );
}
