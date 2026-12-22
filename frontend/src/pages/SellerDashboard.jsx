import { useState, useEffect, useMemo, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  X,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  Menu,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { loginSuccess, logout as logoutAction, DEMO_ACCOUNTS, getRedirectPath } from '../store/slices/authSlice';
import api from '../api/axios';
import { navigate } from '../utils/navigation';
import productApi from '../api/productApi';
import orderApi from '../api/orderApi';
import {
  getMetrics as getSellerMetrics,
  getOrders as getSellerOrders,
  getProducts as getSellerProducts,
} from '../api/sellerDashboardApi';
import BrandLogo from '../components/BrandLogo';
import ConfirmModal from '../components/ConfirmModal/ConfirmModal';
import Toast from '../components/Toast/Toast';
import { INITIAL_DEMO_ORDERS, getMockSellerProducts } from '../components/seller/sellerMockData';
import {
  getStoreInitials,
  normalizeSellerProduct,
  normalizeSellerOrder,
  computeSellerKpis,
} from '../components/seller/sellerNormalizers';
import SellerOverviewTab from '../components/seller/SellerOverviewTab';
import SellerProductsTab from '../components/seller/SellerProductsTab';
import SellerProductModal from '../components/seller/SellerProductModal';
import SellerOrdersTab from '../components/seller/SellerOrdersTab';
import SellerSettingsTab from '../components/seller/SellerSettingsTab';
import styles from './SellerDashboard.module.scss';

export default function SellerDashboard() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const loginDemo = (demoRole = 'seller') => {
    const demoUser = DEMO_ACCOUNTS[demoRole] || DEMO_ACCOUNTS.seller;
    dispatch(loginSuccess(demoUser));
    navigate(getRedirectPath(demoUser.role));
    return demoUser;
  };

  const logout = () => {
    dispatch(logoutAction());
    navigate('/');
    api.get('/logout').catch(() => {});
  };

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Products state
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [catalogSearch, setCatalogSearch] = useState('');

  // Orders state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [serverMetrics, setServerMetrics] = useState(null);
  const [orderFilter, setOrderFilter] = useState('All');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);

  // Create / Edit Product Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
  const [editingProductId, setEditingProductId] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formMrp, setFormMrp] = useState('');
  const [formStock, setFormStock] = useState('25');
  const [formCategory, setFormCategory] = useState('Audio');
  const [formDescription, setFormDescription] = useState('');
  const [formSpecs, setFormSpecs] = useState([{ label: '', value: '' }]);
  const [formImageFiles, setFormImageFiles] = useState([]);
  const [formImagePreviews, setFormImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const fileInputRef = useRef(null);

  // Reusable classy confirm modal state for product deletion
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { id, title } | null
  const [toastMsg, setToastMsg] = useState('');

  // Saved vs. Draft Seller Settings state
  const [savedSettings, setSavedSettings] = useState(() => {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem('supernova_seller_settings') || '{}');
    } catch {
      // ignore
    }
    return {
      storeName:
        saved.storeName ||
        (user?.fullName?.firstName
          ? `${user.fullName.firstName} ${user.fullName.lastName || ''}`.trim()
          : 'Supernova Atelier Studio'),
      contactEmail: saved.contactEmail || user?.email || 'atelier@supernova.design',
      dispatchHub: saved.dispatchHub || 'Supernova Logistics Hub, Savile Row & BKC Artisan Depots',
      gstNumber: saved.gstNumber || '27AABCS1429B1Z5',
      payoutAlerts: typeof saved.payoutAlerts === 'boolean' ? saved.payoutAlerts : true,
      isStoreOpen: typeof saved.isStoreOpen === 'boolean' ? saved.isStoreOpen : true,
    };
  });

  const [draftSettings, setDraftSettings] = useState(savedSettings);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2600);
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    const committed = {
      storeName: draftSettings.storeName.trim() || savedSettings.storeName,
      contactEmail: draftSettings.contactEmail.trim() || savedSettings.contactEmail,
      dispatchHub: draftSettings.dispatchHub.trim() || savedSettings.dispatchHub,
      gstNumber: draftSettings.gstNumber.trim() || savedSettings.gstNumber,
      payoutAlerts: draftSettings.payoutAlerts,
      isStoreOpen: draftSettings.isStoreOpen,
    };
    setSavedSettings(committed);
    setDraftSettings(committed);
    try {
      localStorage.setItem('supernova_seller_settings', JSON.stringify(committed));
    } catch {
      // ignore
    }
    showToast('Settings saved');
  };

  // Check seller role protection
  const isSeller = user && (user.role === 'seller' || user.role === 'admin');

  // ── Fetch Seller Metrics (seller-dashboard service) ──
  const fetchMetrics = async () => {
    if (user?.id?.startsWith('demo-') || user?.role !== 'seller') {
      setServerMetrics(null);
      return;
    }

    try {
      const res = await getSellerMetrics();
      if (res.data && typeof res.data === 'object') {
        setServerMetrics(res.data);
      }
    } catch {
      // Fall back to client-side computed KPIs if metrics endpoint is unreachable
      setServerMetrics(null);
    }
  };

  // ── Fetch Seller Products ──
  const fetchProducts = async () => {
    if (user?.id?.startsWith('demo-')) {
      setProducts(getMockSellerProducts());
      setProductsLoading(false);
      return;
    }

    try {
      setProductsLoading(true);
      let res;
      if (user?.role === 'seller') {
        // Use seller-dashboard microservice for authenticated sellers
        res = await getSellerProducts();
      } else {
        try {
          res = await productApi.get('/seller', { timeout: 1800 });
        } catch {
          res = await productApi.get('/', { timeout: 1800 });
        }
      }

      const list = res.data?.data || res.data?.products || (Array.isArray(res.data) ? res.data : null);
      if (list && list.length > 0) {
        setProducts(list.map(normalizeSellerProduct));
      } else {
        setProducts(getMockSellerProducts());
      }
    } catch {
      setProducts(getMockSellerProducts());
    } finally {
      setProductsLoading(false);
    }
  };

  // ── Fetch Seller Orders ──
  const fetchOrders = async () => {
    if (user?.id?.startsWith('demo-')) {
      setOrders(INITIAL_DEMO_ORDERS);
      setOrdersLoading(false);
      return;
    }

    try {
      setOrdersLoading(true);
      // Use seller-dashboard microservice for authenticated sellers; orderApi otherwise
      const res = user?.role === 'seller'
        ? await getSellerOrders()
        : await orderApi.get('/', { timeout: 1800 });
      const list = res.data?.orders || (Array.isArray(res.data) ? res.data : null);
      if (list && list.length > 0) {
        setOrders(list.map(normalizeSellerOrder));
      } else {
        setOrders(INITIAL_DEMO_ORDERS);
      }
    } catch {
      setOrders(INITIAL_DEMO_ORDERS);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    fetchProducts();
    fetchOrders();
  }, []);

  // ── Computed KPI Metrics ──
  const kpis = useMemo(
    () => computeSellerKpis(orders, products, serverMetrics),
    [orders, products, serverMetrics]
  );

  // ── Handlers for Products Modal ──
  const openCreateModal = () => {
    setModalMode('create');
    setEditingProductId(null);
    setFormTitle('');
    setFormPrice('');
    setFormMrp('');
    setFormStock('25');
    setFormCategory('Audio');
    setFormDescription('');
    setFormSpecs([{ label: '', value: '' }]);
    setFormImageFiles([]);
    setFormImagePreviews([]);
    setExistingImages([]);
    setModalError('');
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setModalMode('edit');
    setEditingProductId(product._id);
    setFormTitle(product.title);
    setFormPrice(String(product.price));
    setFormMrp(product.mrp ? String(product.mrp) : '');
    setFormStock(String(product.stock || 25));
    setFormCategory(product.category || 'Audio');
    setFormDescription(product.description || '');
    setFormSpecs(
      Array.isArray(product.specifications) && product.specifications.length > 0
        ? product.specifications.map((s) => ({
            label: s.label || s.key || '',
            value: s.value || s.val || '',
          }))
        : [{ label: '', value: '' }]
    );
    setFormImageFiles([]);
    setFormImagePreviews([]);
    setExistingImages(product.image ? [product.image] : []);
    setModalError('');
    setModalOpen(true);
  };

  const handleAddSpecRow = () => {
    setFormSpecs((prev) => [...prev, { label: '', value: '' }]);
  };

  const handleSpecChange = (index, field, val) => {
    setFormSpecs((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: val } : row))
    );
  };

  const handleRemoveSpecRow = (index) => {
    setFormSpecs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const computedDiscount = useMemo(() => {
    const priceNum = Number(formPrice);
    const mrpNum = Number(formMrp);
    if (mrpNum > 0 && priceNum > 0 && mrpNum > priceNum) {
      return Math.round(((mrpNum - priceNum) / mrpNum) * 100);
    }
    return 0;
  }, [formPrice, formMrp]);

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setFormImageFiles((prev) => [...prev, ...files]);
    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setFormImagePreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeSelectedImage = (index) => {
    setFormImageFiles((prev) => prev.filter((_, i) => i !== index));
    setFormImagePreviews((prev) => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!formTitle.trim()) {
      setModalError('Product Title is required.');
      return;
    }
    if (!formPrice || Number(formPrice) <= 0) {
      setModalError('Please enter a valid price in ₹.');
      return;
    }
    if (!formDescription.trim()) {
      setModalError('Please enter a product description.');
      return;
    }

    const parsedMrp = formMrp && Number(formMrp) > 0 ? Number(formMrp) : undefined;
    const cleanedSpecs = formSpecs
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label && s.value);

    try {
      setModalLoading(true);

      const formData = new FormData();
      formData.append('title', formTitle.trim());
      formData.append('priceAmount', String(formPrice));
      if (parsedMrp !== undefined) {
        formData.append('mrp', String(parsedMrp));
      }
      if (computedDiscount > 0) {
        formData.append('discount', String(computedDiscount));
      }
      formData.append('stock', String(formStock));
      formData.append('category', formCategory);
      formData.append('description', formDescription.trim());
      formData.append('specifications', JSON.stringify(cleanedSpecs));

      // Append files with field name 'images' for Multer / ImageKit
      formImageFiles.forEach((file) => {
        formData.append('images', file);
      });

      if (modalMode === 'create') {
        let createdProduct = null;
        try {
          const res = await productApi.post('/', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          createdProduct = res.data?.data || res.data?.product || res.data;
        } catch {
          // If server fails or is offline, generate optimistic product
          createdProduct = {
            _id: 'prod_' + Date.now(),
            title: formTitle.trim(),
            price: Number(formPrice),
            mrp: parsedMrp,
            discount: computedDiscount,
            stock: Number(formStock),
            category: formCategory,
            description: formDescription.trim(),
            specifications: cleanedSpecs,
            image: formImagePreviews[0] || 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=420&q=70',
            status: 'ACTIVE',
          };
        }

        setProducts((prev) => [
          {
            _id: createdProduct._id || 'prod_' + Date.now(),
            title: createdProduct.title || formTitle.trim(),
            price: Number(createdProduct.price?.amount ?? createdProduct.price ?? formPrice),
            mrp: createdProduct.mrp !== undefined ? Number(createdProduct.mrp) : parsedMrp,
            discount: createdProduct.discount !== undefined ? Number(createdProduct.discount) : computedDiscount,
            stock: Number(createdProduct.stock || formStock),
            category: createdProduct.category || formCategory,
            description: createdProduct.description || formDescription.trim(),
            specifications: Array.isArray(createdProduct.specifications) ? createdProduct.specifications : cleanedSpecs,
            image: formImagePreviews[0] || createdProduct.images?.[0]?.url || 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=420&q=70',
            status: 'ACTIVE',
          },
          ...prev,
        ]);
        showToast('Product added to catalog');
      } else {
        // Edit Mode
        try {
          await productApi.patch(`/${editingProductId}`, {
            title: formTitle.trim(),
            price: { amount: Number(formPrice), currency: 'INR' },
            ...(parsedMrp !== undefined ? { mrp: parsedMrp } : { mrp: null }),
            discount: computedDiscount,
            stock: Number(formStock),
            category: formCategory,
            description: formDescription.trim(),
            specifications: cleanedSpecs,
          });
        } catch {
          // Fallback optimistic update
        }

        setProducts((prev) =>
          prev.map((p) =>
            p._id === editingProductId
              ? {
                  ...p,
                  title: formTitle.trim(),
                  price: Number(formPrice),
                  mrp: parsedMrp,
                  discount: computedDiscount,
                  stock: Number(formStock),
                  category: formCategory,
                  description: formDescription.trim(),
                  specifications: cleanedSpecs,
                  image: formImagePreviews[0] || existingImages[0] || p.image,
                }
              : p
          )
        );
        showToast('Product updated');
      }

      setModalOpen(false);
    } catch (err) {
      setModalError(err.message || 'Operation failed. Please try again.');
    } finally {
      setModalLoading(false);
    }
  };

  // ── Delete Product Handler with Classy Minimalist ConfirmModal ──
  const handleDeleteProduct = (id, title) => {
    setDeleteConfirm({ id, title });
  };

  const confirmDeleteProduct = async () => {
    if (!deleteConfirm) return;
    const { id } = deleteConfirm;
    setDeleteConfirm(null);

    try {
      await productApi.delete(`/${id}`);
    } catch {
      // Optimistic delete on failure
    }
    setProducts((prev) => prev.filter((p) => p._id !== id));
    showToast('Product removed');
  };

  // ── Update Order Fulfillment Status ──
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await orderApi.patch(`/${orderId}/status`, { status: newStatus });
    } catch {
      // Optimistic update
    }
    setOrders((prev) =>
      prev.map((o) => (o._id === orderId ? { ...o, status: newStatus } : o))
    );
    showToast('Order status updated');
  };

  // ── Filtered Products for Catalog ──
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.title.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        p.category.toLowerCase().includes(catalogSearch.toLowerCase());
      return matchSearch;
    });
  }, [products, catalogSearch]);

  // ── Top 5 Products for Overview preview table ──
  const overviewProducts = useMemo(() => products.slice(0, 5), [products]);

  // ── Filtered Orders for Tab 3 ──
  const filteredOrders = useMemo(() => {
    if (orderFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  // ── Filtered Incoming Orders for Overview Right Feed (active/unfulfilled only) ──
  const activeOrdersList = useMemo(() => {
    return orders.filter(
      (o) => o.status === 'PENDING' || o.status === 'CONFIRMED' || o.status === 'SHIPPED'
    );
  }, [orders]);

  const incomingFeedOrders = useMemo(() => activeOrdersList.slice(0, 4), [activeOrdersList]);

  // ── Seller Role Gate Screen ──
  if (!isSeller) {
    return (
      <div className={styles.gateContainer}>
        <div className={styles.gateCard}>
          <div className={styles.gateIconWrap}>
            <ShieldCheck size={28} />
          </div>
          <h2 className={styles.gateTitle}>Seller Studio Access Restricted</h2>
          <p className={styles.gateDesc}>
            You need a verified <strong>Seller</strong> account to access the merchant management suite.
          </p>
          <div className={styles.gateActions}>
            <button
              type="button"
              className={styles.demoLoginBtn}
              onClick={() => loginDemo('seller')}
            >
              <Sparkles size={14} style={{ display: 'inline', marginRight: 6 }} />
              Open Instant Demo Seller Session
            </button>
            <button
              type="button"
              className={styles.secondaryGateBtn}
              onClick={() => navigate('/login?role=seller')}
            >
              Sign In as Seller
            </button>
            <button
              type="button"
              className={styles.secondaryGateBtn}
              onClick={() => navigate('/sell')}
            >
              Apply to Merchant Program
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.dashboardLayout}>
      {mobileNavOpen && (
        <div
          className={styles.mobileDrawerBackdrop}
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── 1. Persistent Left Sidebar (240px wide) ── */}
      <aside className={`${styles.sidebar} ${mobileNavOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarTop}>
          {/* Brand Logo with signature planet-ring icon + subtle SELLER badge */}
          <div className={styles.brandHeaderRow}>
            <div className={styles.brandLink}>
              <BrandLogo href="/" />
              <span className={styles.sellerBadgePill}>SELLER</span>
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
          <nav className={styles.navMenu}>
            <button
              type="button"
              className={`${styles.navTabBtn} ${activeTab === 'overview' ? styles.activeTab : ''}`}
              onClick={() => {
                setActiveTab('overview');
                setMobileNavOpen(false);
              }}
            >
              <span className={styles.tabIconWrap}>
                <LayoutDashboard size={17} />
              </span>
              <span>Overview</span>
            </button>

            <button
              type="button"
              className={`${styles.navTabBtn} ${activeTab === 'products' ? styles.activeTab : ''}`}
              onClick={() => {
                setActiveTab('products');
                setMobileNavOpen(false);
              }}
            >
              <span className={styles.tabIconWrap}>
                <Package size={17} />
              </span>
              <span>Products</span>
            </button>

            <button
              type="button"
              className={`${styles.navTabBtn} ${activeTab === 'orders' ? styles.activeTab : ''}`}
              onClick={() => {
                setActiveTab('orders');
                setMobileNavOpen(false);
              }}
            >
              <span className={styles.tabIconWrap}>
                <ShoppingCart size={17} />
              </span>
              <span>Orders</span>
            </button>

            <button
              type="button"
              className={`${styles.navTabBtn} ${activeTab === 'settings' ? styles.activeTab : ''}`}
              onClick={() => {
                setActiveTab('settings');
                setMobileNavOpen(false);
              }}
            >
              <span className={styles.tabIconWrap}>
                <Settings size={17} />
              </span>
              <span>Settings</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Bottom: Compact Cohesive Store Card */}
        <div className={styles.sidebarBottom}>
          <div className={`${styles.sellerProfileCard} ${activeTab === 'settings' ? styles.sellerProfileActive : ''}`}>
            <button
              type="button"
              className={styles.sellerCardTrigger}
              onClick={() => {
                setActiveTab('settings');
                setMobileNavOpen(false);
              }}
              title="Open Store Profile & Payout Settings"
            >
              <div className={styles.sidebarMonogram}>
                {getStoreInitials(savedSettings.storeName)}
              </div>
              <div className={styles.profileMeta}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <span className={styles.sellerName}>{savedSettings.storeName}</span>
                  <span
                    className={savedSettings.isStoreOpen ? styles.greenDot : styles.amberDot}
                    title={savedSettings.isStoreOpen ? 'Verified Active' : 'Vacation Mode'}
                    style={{ flexShrink: 0 }}
                  />
                </div>
                <span className={styles.sellerEmail}>{savedSettings.contactEmail}</span>
              </div>
              <ChevronRight size={14} color="#71717A" style={{ flexShrink: 0 }} />
            </button>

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

      {/* ── Main Content Area ── */}
      <div className={styles.mainContent}>
        {/* Top Header Bar */}
        <header className={styles.studioHeader}>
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
              <span className={styles.breadcrumbRoot}>STUDIO</span>
              <span className={styles.breadcrumbSep}>/</span>
              <span className={styles.breadcrumbCurrent}>
                {activeTab === 'overview'
                  ? 'Overview'
                  : activeTab === 'products'
                  ? 'Product Catalog'
                  : activeTab === 'orders'
                  ? 'Orders & Fulfillment'
                  : 'Storefront Settings'}
              </span>
            </div>
          </div>
        </header>

        {/* Tab Viewport */}
        <main className={styles.tabViewport}>
          {activeTab === 'overview' && (
            <SellerOverviewTab
              kpis={kpis}
              overviewProducts={overviewProducts}
              activeOrdersList={activeOrdersList}
              incomingFeedOrders={incomingFeedOrders}
              onNavigateTab={setActiveTab}
              onUpdateOrderStatus={handleUpdateOrderStatus}
            />
          )}

          {activeTab === 'products' && (
            <SellerProductsTab
              catalogSearch={catalogSearch}
              onSearchChange={setCatalogSearch}
              filteredProducts={filteredProducts}
              onOpenCreateModal={openCreateModal}
              onOpenEditModal={openEditModal}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activeTab === 'orders' && (
            <SellerOrdersTab
              orderFilter={orderFilter}
              onOrderFilterChange={setOrderFilter}
              filteredOrders={filteredOrders}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              selectedOrderDetails={selectedOrderDetails}
              onSelectOrderDetails={setSelectedOrderDetails}
            />
          )}

          {activeTab === 'settings' && (
            <SellerSettingsTab
              draftSettings={draftSettings}
              setDraftSettings={setDraftSettings}
              onSaveSettings={handleSaveSettings}
            />
          )}
        </main>
      </div>

      {/* ── Create / Edit Product Modal ── */}
      {modalOpen && (
        <SellerProductModal
          modalMode={modalMode}
          modalError={modalError}
          modalLoading={modalLoading}
          formTitle={formTitle}
          setFormTitle={setFormTitle}
          formPrice={formPrice}
          setFormPrice={setFormPrice}
          formMrp={formMrp}
          setFormMrp={setFormMrp}
          computedDiscount={computedDiscount}
          formStock={formStock}
          setFormStock={setFormStock}
          formCategory={formCategory}
          setFormCategory={setFormCategory}
          formDescription={formDescription}
          setFormDescription={setFormDescription}
          fileInputRef={fileInputRef}
          handleImageSelect={handleImageSelect}
          existingImages={existingImages}
          formImagePreviews={formImagePreviews}
          removeExistingImage={removeExistingImage}
          removeSelectedImage={removeSelectedImage}
          formSpecs={formSpecs}
          handleAddSpecRow={handleAddSpecRow}
          handleSpecChange={handleSpecChange}
          handleRemoveSpecRow={handleRemoveSpecRow}
          onClose={() => setModalOpen(false)}
          onSubmit={handleModalSubmit}
        />
      )}

      {/* ── Reusable Classy Minimalist ConfirmModal ── */}
      <ConfirmModal
        isOpen={Boolean(deleteConfirm)}
        title="Delete Product?"
        description={deleteConfirm ? `Are you sure you want to delete "${deleteConfirm.title}"? This action cannot be undone.` : ''}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={confirmDeleteProduct}
        onCancel={() => setDeleteConfirm(null)}
      />

      {toastMsg && <Toast message={toastMsg} onClose={() => setToastMsg('')} />}
    </div>
  );
}
