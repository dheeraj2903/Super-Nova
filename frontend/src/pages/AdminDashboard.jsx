import { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingCart,
  Search,
  Trash2,
  TrendingUp,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  ChevronRight,
  Settings,
  Menu,
  X,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { navigate } from '../utils/navigation';
import productApi from '../api/productApi';
import { mockProducts } from '../data/mockProducts';
import Toast from '../components/Toast/Toast';
import ConfirmModal from '../components/ConfirmModal/ConfirmModal';
import BrandLogo from '../components/BrandLogo';
import styles from './AdminDashboard.module.scss';

// Initial verified merchants
const INITIAL_SELLERS = [
  {
    id: 'sel_1',
    name: 'Supernova Atelier Studio',
    handle: 'supernova_atelier',
    email: 'atelier@supernova.design',
    productsCount: 14,
    ordersCount: 182,
    revenue: 184500,
    status: 'ACTIVE',
  },
  {
    id: 'sel_2',
    name: 'Nordic Sound Labs',
    handle: 'nordic_sound',
    email: 'contact@nordicsound.io',
    productsCount: 8,
    ordersCount: 94,
    revenue: 98200,
    status: 'ACTIVE',
  },
  {
    id: 'sel_3',
    name: 'Verve Chrono Works',
    handle: 'verve_chrono',
    email: 'team@vervechrono.com',
    productsCount: 6,
    ordersCount: 78,
    revenue: 142000,
    status: 'ACTIVE',
  },
  {
    id: 'sel_4',
    name: 'Artisan Brass & Ceramic',
    handle: 'artisan_craft',
    email: 'studio@artisanbrass.in',
    productsCount: 11,
    ordersCount: 112,
    revenue: 116400,
    status: 'ACTIVE',
  },
  {
    id: 'sel_5',
    name: 'Komorebi Paper Goods',
    handle: 'komorebi_kyoto',
    email: 'orders@komorebi.jp',
    productsCount: 5,
    ordersCount: 36,
    revenue: 42800,
    status: 'SUSPENDED',
  },
  {
    id: 'sel_6',
    name: 'Apex Precision Optics',
    handle: 'apex_optics',
    email: 'sales@apexoptics.de',
    productsCount: 9,
    ordersCount: 65,
    revenue: 89300,
    status: 'ACTIVE',
  },
  {
    id: 'sel_7',
    name: 'Atelier Mono',
    handle: 'atelier_mono',
    email: 'hello@ateliermono.in',
    productsCount: 4,
    ordersCount: 0,
    revenue: 0,
    status: 'PENDING',
  },
];

// Initial demo orders monitor
const INITIAL_ADMIN_ORDERS = [
  {
    id: 'ord_1',
    orderNumber: 'SN-98421A',
    customer: 'Elena Rostova',
    customerEmail: 'elena@supernova.design',
    items: 'AuraWave ANC Studio Headphones + 1 item',
    total: 5298,
    payment: 'UPI Verified',
    status: 'CONFIRMED',
  },
  {
    id: 'ord_2',
    orderNumber: 'SN-98422B',
    customer: 'Marcus Vance',
    customerEmail: 'marcus.v@atelier.io',
    items: 'Verve Chrono Minimalist Watch',
    total: 7899,
    payment: 'Card Verified',
    status: 'CONFIRMED',
  },
  {
    id: 'ord_3',
    orderNumber: 'SN-98423C',
    customer: 'Ananya Sharma',
    customerEmail: 'ananya.s@studio.in',
    items: 'Lumino Architectural Brass Lamp + 2 items',
    total: 9597,
    payment: 'UPI Verified',
    status: 'SHIPPED',
  },
  {
    id: 'ord_4',
    orderNumber: 'SN-98424D',
    customer: 'Kenji Takahashi',
    customerEmail: 'kenji.t@design.jp',
    items: 'Apex Japanese Ceramic Pour-Over',
    total: 2199,
    payment: 'NetBanking',
    status: 'DELIVERED',
  },
  {
    id: 'ord_5',
    orderNumber: 'SN-98425E',
    customer: 'Claire Dupont',
    customerEmail: 'claire.d@paris.fr',
    items: 'AuraWave ANC Studio Headphones',
    total: 3499,
    payment: 'Card Verified',
    status: 'PROCESSING',
  },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('Overview'); // 'Overview' | 'Sellers' | 'Products' | 'Orders' | 'Profile'
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sellers, setSellers] = useState(INITIAL_SELLERS);
  const [sellerSearch, setSellerSearch] = useState('');
  const [products, setProducts] = useState(mockProducts);
  const [productSearch, setProductSearch] = useState('');
  const [orders] = useState(INITIAL_ADMIN_ORDERS);
  const [toast, setToast] = useState('');
  const [productToDelete, setProductToDelete] = useState(null); // { _id, title } | null
  const [adminDisplayName, setAdminDisplayName] = useState(
    user?.fullName
      ? `${user.fullName.firstName || ''} ${user.fullName.lastName || ''}`.trim() || user.username
      : user?.username || 'Platform Admin'
  );
  const [adminEmailInput, setAdminEmailInput] = useState(user?.email || 'admin@supernova.design');
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(true);

  const platformMetrics = useMemo(() => {
    const revenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const activeSellersCount = sellers.filter((s) => s.status === 'ACTIVE').length;
    const deliveredCount = orders.filter((o) => o.status === 'DELIVERED').length;
    const pendingOrdersCount = orders.filter(
      (o) => o.status === 'PENDING' || o.status === 'PROCESSING' || o.status === 'CONFIRMED'
    ).length;
    return {
      revenue,
      orderCount: orders.length,
      activeSellersCount,
      deliveredCount,
      pendingOrdersCount,
    };
  }, [orders, sellers]);

  const categoryBreakdown = useMemo(() => {
    const buckets = {
      Electronics: 0,
      Apparel: 0,
      'Home Decor': 0,
      Audio: 0,
      Accessories: 0,
    };

    products.forEach((p) => {
      const cat = p.category === 'Footwear' ? 'Apparel' : p.category === 'Bags' ? 'Accessories' : p.category;
      if (buckets[cat] !== undefined) {
        buckets[cat] += Number(p.price) || 1999;
      }
    });

    const total = Object.values(buckets).reduce((s, v) => s + v, 0) || 1;
    return Object.entries(buckets).map(([name, value]) => ({
      name,
      value,
      percent: Math.max(8, Math.round((value / total) * 100)),
    }));
  }, [products]);

  const topSellers = useMemo(
    () =>
      [...sellers]
        .filter((s) => s.status === 'ACTIVE')
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 4),
    [sellers]
  );

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  // Fetch live products with immediate demo bypass & fast fallback
  useEffect(() => {
    if (user?.id?.startsWith('demo-')) return;
    let isMounted = true;
    async function loadProducts() {
      try {
        const res = await productApi.get('/', { timeout: 1800 });
        if (
          res.data &&
          Array.isArray(res.data.products) &&
          res.data.products.length > 0
        ) {
          if (isMounted) setProducts(res.data.products);
        }
      } catch {
        // Fallback to mockProducts already set
      }
    }
    loadProducts();
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Filter sellers
  const filteredSellers = useMemo(() => {
    const q = sellerSearch.trim().toLowerCase();
    if (!q) return sellers;
    return sellers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.handle.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [sellers, sellerSearch]);

  // Filter products
  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  // Toggle seller status
  const toggleSellerStatus = (id) => {
    setSellers((prev) =>
      prev.map((seller) => {
        if (seller.id === id) {
          const nextStatus = seller.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
          showToast(
            `${seller.name} is now ${nextStatus === 'ACTIVE' ? 'activated' : 'suspended'}`
          );
          return { ...seller, status: nextStatus };
        }
        return seller;
      })
    );
  };

  // Remove product with Classy Minimalist ConfirmModal
  const handleRemoveProduct = (id) => {
    const target = products.find((p) => p._id === id);
    if (target) {
      setProductToDelete(target);
    } else {
      setProductToDelete({ _id: id, title: 'Product' });
    }
  };

  const confirmRemoveProduct = () => {
    if (!productToDelete) return;
    const { _id, title } = productToDelete;
    setProductToDelete(null);
    setProducts((prev) => prev.filter((p) => p._id !== _id));
    showToast(`"${title.slice(0, 20)}…" removed from catalog`);
  };

  const adminName = user?.fullName
    ? `${user.fullName.firstName || ''} ${user.fullName.lastName || ''}`.trim() || user.username
    : user?.username || 'Platform Admin';

  return (
    <div className={styles.dashboardLayout}>
      {mobileNavOpen && (
        <div
          className={styles.mobileDrawerBackdrop}
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── 1. Left Sidebar (230px wide) ── */}
      <aside className={`${styles.sidebar} ${mobileNavOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarTop}>
          {/* Brand Wordmark + ADMIN Pill */}
          <div className={styles.brandHeaderRow}>
            <div className={styles.brandLink}>
              <BrandLogo href="/" />
              <span className={styles.adminBadge}>ADMIN</span>
            </div>
            <button
              type="button"
              className={styles.mobileCloseBtn}
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          {/* 4 Navigation Tabs */}
          <nav className={styles.navMenu} aria-label="Admin Navigation">
            <button
              className={`${styles.navTabBtn} ${activeTab === 'Overview' ? styles.activeTab : ''}`}
              onClick={() => {
                setActiveTab('Overview');
                setMobileNavOpen(false);
              }}
            >
              <span className={styles.tabIconWrap}>
                <LayoutDashboard size={16} strokeWidth={2} />
              </span>
              <span>Overview</span>
            </button>

            <button
              className={`${styles.navTabBtn} ${activeTab === 'Sellers' ? styles.activeTab : ''}`}
              onClick={() => {
                setActiveTab('Sellers');
                setMobileNavOpen(false);
              }}
            >
              <span className={styles.tabIconWrap}>
                <Store size={16} strokeWidth={2} />
              </span>
              <span>Sellers</span>
            </button>

            <button
              className={`${styles.navTabBtn} ${activeTab === 'Products' ? styles.activeTab : ''}`}
              onClick={() => {
                setActiveTab('Products');
                setMobileNavOpen(false);
              }}
            >
              <span className={styles.tabIconWrap}>
                <Package size={16} strokeWidth={2} />
              </span>
              <span>Products</span>
            </button>

            <button
              className={`${styles.navTabBtn} ${activeTab === 'Orders' ? styles.activeTab : ''}`}
              onClick={() => {
                setActiveTab('Orders');
                setMobileNavOpen(false);
              }}
            >
              <span className={styles.tabIconWrap}>
                <ShoppingCart size={16} strokeWidth={2} />
              </span>
              <span>Orders</span>
            </button>
          </nav>
        </div>

        {/* Bottom Sidebar: Compact Cohesive Admin Card */}
        <div className={styles.sidebarBottom}>
          <div className={`${styles.adminProfileCard} ${activeTab === 'Profile' ? styles.adminProfileActive : ''}`}>
            <button
              type="button"
              className={styles.adminCardTrigger}
              onClick={() => {
                setActiveTab('Profile');
                setMobileNavOpen(false);
              }}
              title="Open Admin Profile & Preferences"
            >
              <div className={styles.sidebarMonogram}>
                {adminDisplayName
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase() || 'PA'}
              </div>
              <div className={styles.sidebarIdentityText}>
                <div className={styles.adminName}>{adminDisplayName}</div>
                <div className={styles.adminEmail}>{adminEmailInput}</div>
              </div>
              <ChevronRight size={14} color="#71717A" style={{ flexShrink: 0 }} />
            </button>

            <div className={styles.activeBadge}>
              <span className={styles.greenDot} />
              <span>ACTIVE SESSION</span>
            </div>

            <div className={styles.sidebarCardActions}>
              <button
                type="button"
                className={styles.sidebarStoreBtn}
                onClick={() => navigate('/')}
              >
                <span>View Storefront</span>
                <ExternalLink size={12} />
              </button>
              <button
                type="button"
                className={styles.sidebarLogoutBtn}
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ── 2. Main Content Area ── */}
      <main className={styles.mainContent}>
        {/* Top Header Bar */}
        <header className={styles.topBar}>
          <div className={styles.headerLeftGroup}>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className={styles.breadcrumbWrap}>
              <span className={styles.breadcrumbRoot}>SUPERNOVA ADMIN</span>
              <span className={styles.breadcrumbDivider}>/</span>
              <span className={styles.breadcrumbCurrent}>{activeTab.toUpperCase()}</span>
            </div>
          </div>

          <div className={styles.systemStatus}>
            <span className={styles.greenDot} />
            <span>Operational &bull; 99.98%</span>
          </div>
        </header>

        {/* Page Body */}
        <div className={styles.pageBody}>
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'Overview' && (
            <div>
              <div className={styles.sectionHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Platform Overview</h1>
                  <p className={styles.pageSubtitle}>
                    Real-time operational metrics, merchant activity, and global platform volume.
                  </p>
                </div>
              </div>

              {/* 4 Compact KPI Cards */}
              <div className={styles.kpiGrid}>
                {/* 1. PLATFORM REVENUE */}
                <div className={styles.kpiCard}>
                  <div className={styles.kpiTop}>
                    <span className={styles.kpiLabel}>Platform Revenue</span>
                    <div className={styles.kpiIconWrap}>
                      <CreditCard size={16} />
                    </div>
                  </div>
                  <div className={styles.kpiValue}>₹{platformMetrics.revenue.toLocaleString('en-IN')}</div>
                  <div className={styles.kpiTrend}>
                    <TrendingUp size={13} /> From {platformMetrics.orderCount} active orders
                  </div>
                </div>

                {/* 2. TOTAL ORDERS */}
                <div className={styles.kpiCard}>
                  <div className={styles.kpiTop}>
                    <span className={styles.kpiLabel}>Total Orders</span>
                    <div className={styles.kpiIconWrap}>
                      <ShoppingCart size={16} />
                    </div>
                  </div>
                  <div className={styles.kpiValue}>{platformMetrics.orderCount}</div>
                  <div className={styles.kpiTrend}>
                    <CheckCircle2 size={13} /> {platformMetrics.deliveredCount} delivered
                  </div>
                </div>

                {/* 3. ACTIVE SELLERS */}
                <div className={styles.kpiCard}>
                  <div className={styles.kpiTop}>
                    <span className={styles.kpiLabel}>Active Sellers</span>
                    <div className={styles.kpiIconWrap}>
                      <Store size={16} />
                    </div>
                  </div>
                  <div className={styles.kpiValue}>{platformMetrics.activeSellersCount} Ateliers</div>
                  <div className={styles.kpiTrend} style={{ color: '#71717A' }}>
                    <ShieldCheck size={13} /> Verified merchant network
                  </div>
                </div>

                {/* 4. LIVE PRODUCTS */}
                <div className={styles.kpiCard}>
                  <div className={styles.kpiTop}>
                    <span className={styles.kpiLabel}>Live Products</span>
                    <div className={styles.kpiIconWrap}>
                      <Package size={16} />
                    </div>
                  </div>
                  <div className={styles.kpiValue}>{products.length} Items</div>
                  <div className={styles.kpiTrend} style={{ color: '#C46210' }}>
                    <Sparkles size={13} /> Across 6 categories
                  </div>
                </div>
              </div>

              {/* 2-Column Minimalist Overview Grid (62% Left / 38% Right) */}
              <div className={styles.overviewSplitGrid}>
                {/* Left Column */}
                <div className={styles.overviewColStack}>
                  {/* 1. Category Revenue Breakdown Card */}
                  <div className={styles.activityCard}>
                    <div className={styles.cardHead}>
                      <span>Category Revenue Breakdown</span>
                      <span className={styles.cardHeadMeta}>
                        {products.length} Active SKUs
                      </span>
                    </div>
                    <div className={styles.categoryBarsList}>
                      {categoryBreakdown.map((cat) => (
                        <div key={cat.name} className={styles.categoryBarRow}>
                          <div className={styles.categoryBarMeta}>
                            <span className={styles.categoryBarName}>{cat.name}</span>
                            <span className={styles.categoryBarPct}>{cat.percent}%</span>
                          </div>
                          <div className={styles.categoryBarTrack}>
                            <div
                              className={styles.categoryBarFill}
                              style={{ width: `${cat.percent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. Compact Recent Platform Activity Card (Top 4 realistic events) */}
                  <div className={styles.activityCard}>
                    <div className={styles.cardHead}>
                      <span>Recent Platform Activity</span>
                      <span className={styles.cardHeadMeta}>Updated just now</span>
                    </div>

                    <div className={styles.activityList}>
                      <div className={styles.activityItem}>
                        <span className={styles.activityDot} />
                        <div className={styles.activityContent}>
                          <div className={styles.activityText}>
                            Order <strong>#SN-98421A</strong> (₹5,298) paid via UPI.
                          </div>
                          <div className={styles.activityTime}>14 minutes ago &bull; Orders</div>
                        </div>
                      </div>

                      <div className={styles.activityItem}>
                        <span className={styles.activityDot} />
                        <div className={styles.activityContent}>
                          <div className={styles.activityText}>
                            Order <strong>#SN-98423C</strong> (₹9,597) shipped via Express Courier.
                          </div>
                          <div className={styles.activityTime}>45 minutes ago &bull; Fulfillment</div>
                        </div>
                      </div>

                      <div className={styles.activityItem}>
                        <span className={styles.activityDot} />
                        <div className={styles.activityContent}>
                          <div className={styles.activityText}>
                            Order <strong>#SN-98422B</strong> (₹7,899) confirmed via Card.
                          </div>
                          <div className={styles.activityTime}>2 hours ago &bull; Orders</div>
                        </div>
                      </div>

                      <div className={styles.activityItem}>
                        <span className={styles.activityDot} />
                        <div className={styles.activityContent}>
                          <div className={styles.activityText}>
                            Platform volume reached <strong>₹{platformMetrics.revenue.toLocaleString('en-IN')}</strong> across {platformMetrics.orderCount} orders.
                          </div>
                          <div className={styles.activityTime}>3 hours ago &bull; Revenue</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className={styles.overviewColStack}>
                  {/* Top Performing Sellers Card */}
                  <div className={styles.activityCard}>
                    <div className={styles.cardHead}>
                      <span>Top Performing Sellers</span>
                      <button
                        type="button"
                        className={styles.manageLinkBtn}
                        onClick={() => setActiveTab('Sellers')}
                      >
                        Manage Sellers &rarr;
                      </button>
                    </div>

                    <div className={styles.topSellersList}>
                      {topSellers.map((seller, idx) => (
                        <div key={seller.id} className={styles.topSellerRow}>
                          <div className={styles.topSellerIdentity}>
                            <span className={styles.sellerRank}>{idx + 1}</span>
                            <div className={styles.topSellerInfo}>
                              <div className={styles.topSellerName}>{seller.name}</div>
                              <div className={styles.topSellerMeta}>
                                @{seller.handle} &bull; {seller.ordersCount} orders
                              </div>
                            </div>
                          </div>
                          <div className={styles.topSellerRevenue}>
                            ₹{seller.revenue.toLocaleString('en-IN')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SELLERS (Sellers Management) */}
          {activeTab === 'Sellers' && (
            <div>
              <div className={styles.sectionHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Sellers Management</h1>
                  <p className={styles.pageSubtitle}>
                    Supervise verified artisan ateliers, track performance, and manage vendor publishing privileges.
                  </p>
                </div>
              </div>

              {/* Search Bar + Count */}
              <div className={styles.tableControls}>
                <div className={styles.searchWrap}>
                  <Search size={15} className={styles.searchIcon} />
                  <input
                    type="text"
                    placeholder="Filter by seller name, handle, or email..."
                    value={sellerSearch}
                    onChange={(e) => setSellerSearch(e.target.value)}
                    className={styles.searchInput}
                  />
                </div>

                <div className={styles.countBadge}>
                  Showing {filteredSellers.length} of {sellers.length} sellers
                </div>
              </div>

              {/* Sellers Table */}
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Seller / Store</th>
                      <th>Email</th>
                      <th>Products</th>
                      <th>Orders</th>
                      <th>Revenue (₹)</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSellers.map((seller) => (
                      <tr key={seller.id}>
                        <td>
                          <div className={styles.sellerCell}>
                            <span className={styles.sellerNameText}>{seller.name}</span>
                            <span className={styles.sellerHandle}>@{seller.handle}</span>
                          </div>
                        </td>
                        <td style={{ color: '#57534E' }}>{seller.email}</td>
                        <td style={{ fontWeight: 600 }}>{seller.productsCount}</td>
                        <td style={{ fontWeight: 600 }}>{seller.ordersCount}</td>
                        <td style={{ fontWeight: 700 }}>₹{seller.revenue.toLocaleString('en-IN')}</td>
                        <td>
                          {seller.status === 'ACTIVE' ? (
                            <span className={styles.statusActive}>
                              <span className={styles.statusDotGreen} /> ACTIVE
                            </span>
                          ) : (
                            <span className={styles.statusSuspended}>
                              <span className={styles.statusDotRed} /> SUSPENDED
                            </span>
                          )}
                        </td>
                        <td>
                          {seller.status === 'ACTIVE' ? (
                            <button
                              onClick={() => toggleSellerStatus(seller.id)}
                              className={styles.suspendBtn}
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              onClick={() => toggleSellerStatus(seller.id)}
                              className={styles.activateBtn}
                            >
                              Activate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: PRODUCTS */}
          {activeTab === 'Products' && (
            <div>
              <div className={styles.sectionHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Product Catalog Supervision</h1>
                  <p className={styles.pageSubtitle}>
                    Audit platform-wide listings across electronics, audio, apparel, and studio essentials.
                  </p>
                </div>
              </div>

              {/* Search Bar + Count */}
              <div className={styles.tableControls}>
                <div className={styles.searchWrap}>
                  <Search size={15} className={styles.searchIcon} />
                  <input
                    type="text"
                    placeholder="Search by product title or category..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className={styles.searchInput}
                  />
                </div>

                <div className={styles.countBadge}>
                  Showing {filteredProducts.length} live products
                </div>
              </div>

              {/* Products Table */}
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price (₹)</th>
                      <th>Rating</th>
                      <th>Status / Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <div className={styles.productCell}>
                            <img src={p.image} alt={p.title} className={styles.productThumb} />
                            <span className={styles.productTitle} title={p.title}>
                              {p.title}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span
                            style={{
                              background: '#F2EFE9',
                              border: '1px solid #E6E1D6',
                              borderRadius: 999,
                              padding: '2px 8px',
                              fontSize: 11.5,
                              color: '#57534E',
                              fontWeight: 600,
                            }}
                          >
                            {p.category}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700 }}>₹{p.price.toLocaleString('en-IN')}</td>
                        <td>
                          <span style={{ color: '#F59E0B', fontWeight: 700 }}>★</span>{' '}
                          <span style={{ fontWeight: 600 }}>{p.rating}</span>
                        </td>
                        <td>
                          <span style={{ color: '#15803D', background: '#ECFDF5', padding: '3px 9px', borderRadius: 999, fontSize: 12, fontWeight: 600 }}>
                            ● In Stock (24)
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => handleRemoveProduct(p._id)}
                            className={styles.removeBtn}
                            title="Remove from platform catalog"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: ORDERS */}
          {activeTab === 'Orders' && (
            <div>
              <div className={styles.sectionHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Orders Monitor</h1>
                  <p className={styles.pageSubtitle}>
                    Real-time transaction clearing, payment verifications, and delivery fulfillments.
                  </p>
                </div>
              </div>

              {/* Orders Table */}
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total (₹)</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((ord) => {
                      const statusClass =
                        ord.status === 'CONFIRMED'
                          ? styles.confirmed
                          : ord.status === 'SHIPPED'
                          ? styles.shipped
                          : ord.status === 'DELIVERED'
                          ? styles.delivered
                          : styles.processing;

                      return (
                        <tr key={ord.id}>
                          <td style={{ fontWeight: 800, letterSpacing: '0.02em' }}>
                            #{ord.orderNumber}
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: 600 }}>{ord.customer}</span>
                              <span style={{ fontSize: 11.5, color: '#71717A' }}>
                                {ord.customerEmail}
                              </span>
                            </div>
                          </td>
                          <td style={{ color: '#57534E', maxWidth: 300 }}>{ord.items}</td>
                          <td style={{ fontWeight: 700 }}>₹{ord.total.toLocaleString('en-IN')}</td>
                          <td>
                            <span
                              style={{
                                background: '#FAF8F5',
                                border: '1px solid #E7E3DC',
                                borderRadius: 999,
                                padding: '3px 9px',
                                fontSize: 11.5,
                                fontWeight: 600,
                                color: '#18181B',
                              }}
                            >
                              {ord.payment}
                            </span>
                          </td>
                          <td>
                            <span className={`${styles.orderBadge} ${statusClass}`}>
                              ● {ord.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* TAB 5: ADMIN PROFILE & PREFERENCES */}
          {activeTab === 'Profile' && (
            <div className={styles.adminProfileTwoCol}>
              <div className={styles.adminIdentityCard}>
                <div className={styles.adminAvatar}>
                  {adminDisplayName
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase() || 'PA'}
                </div>
                <h3 className={styles.adminIdentityName}>{adminDisplayName}</h3>
                <p className={styles.adminIdentityHandle}>@{user?.username || 'platform_admin'}</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <span className={styles.adminBadge}>ADMIN</span>
                  <span className={styles.activeBadge}>
                    <span className={styles.greenDot} />
                    Active Session
                  </span>
                </div>
              </div>

              <form
                className={styles.adminFormCard}
                onSubmit={(e) => {
                  e.preventDefault();
                  showToast('Admin preferences saved');
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Settings size={17} color="#18181B" />
                  <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, margin: 0 }}>
                    Admin Profile &amp; Preferences
                  </h2>
                </div>
                <p style={{ fontSize: 13, color: '#71717A', margin: '0 0 18px' }}>
                  Manage your administrator display name, contact email, and system alerts.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className={styles.adminFieldGroup}>
                    <label htmlFor="adminNameField" className={styles.adminFieldLabel}>DISPLAY NAME</label>
                    <input
                      id="adminNameField"
                      type="text"
                      className={styles.adminInput}
                      value={adminDisplayName}
                      onChange={(e) => setAdminDisplayName(e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.adminFieldGroup}>
                    <label htmlFor="adminEmailField" className={styles.adminFieldLabel}>CONTACT EMAIL</label>
                    <input
                      id="adminEmailField"
                      type="email"
                      className={styles.adminInput}
                      value={adminEmailInput}
                      onChange={(e) => setAdminEmailInput(e.target.value)}
                      required
                    />
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#FAF8F5', border: '1px solid #E7E3DC', borderRadius: 10, cursor: 'pointer' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#18181B' }}>
                      Receive Seller Verification &amp; Payout Alerts
                    </span>
                    <input
                      type="checkbox"
                      checked={emailAlertsEnabled}
                      onChange={(e) => setEmailAlertsEnabled(e.target.checked)}
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18, paddingTop: 14, borderTop: '1px solid #F0ECE3' }}>
                  <button type="submit" className={styles.adminSaveBtn}>
                    Save Preferences
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      {toast && <Toast message={toast} />}

      {/* ── Reusable Classy Minimalist ConfirmModal ── */}
      <ConfirmModal
        isOpen={Boolean(productToDelete)}
        title="Delete Product?"
        description={productToDelete ? `Are you sure you want to remove "${productToDelete.title}" from the catalog?` : ''}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={confirmRemoveProduct}
        onCancel={() => setProductToDelete(null)}
      />
    </div>
  );
}
