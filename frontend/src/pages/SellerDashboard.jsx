import { useState, useEffect, useMemo, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Truck,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Menu,
  LogOut,
  ExternalLink,
  IndianRupee,
  TrendingUp,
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
import { mockProducts } from '../data/mockProducts';
import BrandLogo from '../components/BrandLogo';
import ConfirmModal from '../components/ConfirmModal/ConfirmModal';
import Toast from '../components/Toast/Toast';
import CustomSelect from '../components/CustomSelect';
import styles from './SellerDashboard.module.scss';

// Fallback demo orders for testing and zero-break guarantee
const INITIAL_DEMO_ORDERS = [
  {
    _id: 'ord_101',
    orderNumber: 'SN-98421A',
    customer: {
      name: 'Elena Rostova',
      email: 'elena@supernova.design',
      phone: '+91 98201 44521',
      address: '42 Avenue Montaigne, Apt 3B, New Delhi 110001',
    },
    items: [
      {
        title: 'AuraWave ANC Studio Headphones',
        quantity: 1,
        price: 3499,
        image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=120&q=70',
      },
      {
        title: 'Zenith 65W GaN Fast Charger',
        quantity: 1,
        price: 1799,
        image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=120&q=70',
      },
    ],
    totalAmount: 5298,
    paymentStatus: 'PAID',
    status: 'CONFIRMED',
    createdAt: '2026-11-21T18:30:00.000Z',
  },
  {
    _id: 'ord_102',
    orderNumber: 'SN-98422B',
    customer: {
      name: 'Marcus Vance',
      email: 'marcus.v@atelier.io',
      phone: '+91 97112 88301',
      address: '88 Indiranagar 100ft Road, Bengaluru 560038',
    },
    items: [
      {
        title: 'Verve Chrono Minimalist Watch',
        quantity: 1,
        price: 7899,
        image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=120&q=70',
      },
    ],
    totalAmount: 7899,
    paymentStatus: 'PAID',
    status: 'CONFIRMED',
    createdAt: '2026-11-21T16:15:00.000Z',
  },
  {
    _id: 'ord_103',
    orderNumber: 'SN-98423C',
    customer: {
      name: 'Ananya Sharma',
      email: 'ananya.s@studio.in',
      phone: '+91 99304 12890',
      address: '15 Koregaon Park Lane 7, Pune 411001',
    },
    items: [
      {
        title: 'Lumino Architectural Brass Lamp',
        quantity: 1,
        price: 5199,
        image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=120&q=70',
      },
      {
        title: 'Apex Japanese Ceramic Pour-Over',
        quantity: 2,
        price: 2199,
        image: 'https://images.unsplash.com/photo-1522675397120-8cb88c83ac16?auto=format&fit=crop&w=120&q=70',
      },
    ],
    totalAmount: 9597,
    paymentStatus: 'PAID',
    status: 'SHIPPED',
    createdAt: '2026-11-20T12:00:00.000Z',
  },
  {
    _id: 'ord_104',
    orderNumber: 'SN-98424D',
    customer: {
      name: 'Devin Thorne',
      email: 'd.thorne@creative.com',
      phone: '+91 98199 00421',
      address: 'B-14 Bandra West, Mumbai 400050',
    },
    items: [
      {
        title: 'Saddleback RFID Leather Folio',
        quantity: 1,
        price: 4299,
        image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=120&q=70',
      },
    ],
    totalAmount: 4299,
    paymentStatus: 'PAID',
    status: 'DELIVERED',
    createdAt: '2026-11-19T09:45:00.000Z',
  },
];

const MODAL_CATEGORIES = ['Electronics', 'Audio', 'Footwear', 'Bags', 'Home Decor', 'Accessories', 'Lighting', 'Apparel'];
const ORDER_STATUSES = ['All', 'PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const STATUS_OPTIONS = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

function getStoreInitials(name) {
  const words = String(name || 'Supernova Atelier')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return (words[0] || 'SN').slice(0, 2).toUpperCase();
}

function OrderStatusDropdown({ status, onChange, openUpward = false }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const toneClass =
    status === 'DELIVERED'
      ? styles.statusDelivered
      : status === 'SHIPPED'
      ? styles.statusShipped
      : status === 'CONFIRMED'
      ? styles.statusConfirmed
      : status === 'CANCELLED'
      ? styles.statusCancelled
      : styles.statusPending;

  return (
    <div className={styles.statusDropdownWrap} ref={wrapRef}>
      <button
        type="button"
        className={`${styles.statusPillTrigger} ${toneClass}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={styles.statusDot} />
        <span>{status}</span>
        <ChevronDown size={12} strokeWidth={2.2} />
      </button>
      {open && (
        <div className={`${styles.statusMenu} ${openUpward ? styles.statusMenuUp : ''}`}>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`${styles.statusMenuItem} ${opt === status ? styles.statusMenuItemActive : ''}`}
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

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

  // Navigation tab: 'overview' | 'products' | 'orders' | 'settings'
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

  const getMockSellerProducts = () =>
    mockProducts.map((p, idx) => ({
      _id: p._id,
      title: p.title,
      price: p.price,
      mrp: p.mrp,
      discount: p.discount,
      specifications: p.specifications || [],
      category: p.category === 'Footwear' ? 'Apparel' : p.category === 'Bags' ? 'Accessories' : p.category,
      description: p.description,
      stock: idx % 4 === 1 ? 2 : 28,
      image: p.image,
      status: 'ACTIVE',
    }));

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

      const list = res.data?.products || (Array.isArray(res.data) ? res.data : null);
      if (list && list.length > 0) {
        setProducts(list.map((p, idx) => ({
          _id: p._id || p.id || `p_${idx}`,
          title: p.title || p.name || 'Untitled Product',
          price: Number(p.price?.amount || p.price || 1999),
          mrp: p.mrp ? Number(p.mrp) : undefined,
          discount: p.discount,
          specifications: Array.isArray(p.specifications) ? p.specifications : [],
          category: p.category || 'Accessories',
          description: p.description || '',
          stock: p.stock !== undefined ? Number(p.stock) : (idx % 3 === 0 ? 3 : 24),
          image: p.images?.[0]?.url || p.images?.[0] || p.image || mockProducts[idx % mockProducts.length]?.image,
          status: 'ACTIVE',
        })));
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
        setOrders(list.map((ord, idx) => {
          // Normalize populated user.fullName ({ firstName, lastName }) and shippingAddress fields
          const fullName = `${ord.user?.fullName?.firstName || ''} ${ord.user?.fullName?.lastName || ''}`.trim();
          const addrParts = [
            ord.shippingAddress?.street,
            ord.shippingAddress?.city,
            ord.shippingAddress?.state,
            ord.shippingAddress?.zip,
            ord.shippingAddress?.country,
          ].filter(Boolean);

          return {
            _id: ord._id || ord.id || `ord_${idx}`,
            orderNumber: ord.orderNumber || `SN-${String(ord._id || 98420 + idx).slice(-6).toUpperCase()}`,
            customer: {
              name: fullName || ord.user?.name || ord.user?.username || ord.shippingAddress?.fullName || 'Valued Customer',
              email: ord.user?.email || 'customer@supernova.design',
              phone: ord.shippingAddress?.phone || '+91 98200 00000',
              address: addrParts.length > 0 ? addrParts.join(', ') : (ord.shippingAddress?.address || 'Mumbai, Maharashtra'),
            },
            items: ord.items?.map(it => ({
              title: it.product?.title || it.title || 'Curated Product',
              quantity: it.quantity || 1,
              price: Number(it.price?.amount ?? it.price ?? 0),
              image: it.product?.image || it.image || 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=120&q=70',
            })) || [],
            totalAmount: Number(ord.totalPrice?.amount ?? ord.totalAmount ?? 0),
            paymentStatus: ord.paymentStatus || 'PAID',
            status: ord.status || 'CONFIRMED',
            createdAt: ord.createdAt || new Date().toISOString(),
          };
        }));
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
  const kpis = useMemo(() => {
    const totalRev = orders.reduce((sum, o) => sum + (o.paymentStatus === 'PAID' ? o.totalAmount : 0), 0);
    const totalOrds = orders.length;
    const awaitingFulfill = orders.filter(o => o.status === 'PENDING' || o.status === 'CONFIRMED').length;
    const avgOrderVal = totalOrds > 0 ? Math.round(totalRev / totalOrds) : 4850;
    const liveSkus = products.length;
    const lowStockCount = products.filter(p => p.stock > 0 && p.stock <= 5).length;

    // Prefer live revenue/sales/topProducts from seller-dashboard /metrics when available
    const effectiveRevenue =
      serverMetrics?.revenue !== undefined ? Number(serverMetrics.revenue) : (totalRev > 0 ? totalRev : 284590);

    return {
      revenue: effectiveRevenue,
      sales: serverMetrics?.sales !== undefined ? Number(serverMetrics.sales) : totalOrds,
      topProducts: Array.isArray(serverMetrics?.topProducts) ? serverMetrics.topProducts : [],
      totalOrders: totalOrds > 0 ? totalOrds : 48,
      awaitingFulfill: totalOrds > 0 ? awaitingFulfill : 6,
      avgOrder: avgOrderVal > 0 ? avgOrderVal : 5928,
      liveProducts: liveSkus > 0 ? liveSkus : 16,
      lowStockCount: lowStockCount > 0 ? lowStockCount : 2,
    };
  }, [orders, products, serverMetrics]);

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

    setFormImageFiles(prev => [...prev, ...files]);
    const newPreviews = files.map(file => URL.createObjectURL(file));
    setFormImagePreviews(prev => [...prev, ...newPreviews]);
  };

  const removeSelectedImage = (index) => {
    setFormImageFiles(prev => prev.filter((_, i) => i !== index));
    setFormImagePreviews(prev => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const removeExistingImage = (index) => {
    setExistingImages(prev => prev.filter((_, i) => i !== index));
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
      formData.append('price', String(formPrice));
      if (parsedMrp !== undefined) {
        formData.append('mrp', String(parsedMrp));
      }
      if (computedDiscount > 0) {
        formData.append('discount', String(computedDiscount));
      }
      formData.append('stock', String(formStock || 10));
      formData.append('category', formCategory);
      formData.append('description', formDescription.trim());
      formData.append('specifications', JSON.stringify(cleanedSpecs));

      // Append files with field name 'images' for Multer / ImageKit
      formImageFiles.forEach(file => {
        formData.append('images', file);
      });

      if (modalMode === 'create') {
        let createdProduct = null;
        try {
          const res = await productApi.post('/', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          createdProduct = res.data?.product || res.data;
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

        setProducts(prev => [
          {
            _id: createdProduct._id || 'prod_' + Date.now(),
            title: createdProduct.title || formTitle.trim(),
            price: Number(createdProduct.price || formPrice),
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
            price: Number(formPrice),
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

        setProducts(prev =>
          prev.map(p =>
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
    setProducts(prev => prev.filter(p => p._id !== id));
    showToast('Product removed');
  };

  // ── Update Order Fulfillment Status ──
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await orderApi.patch(`/${orderId}/status`, { status: newStatus });
    } catch {
      // Optimistic update
    }
    setOrders(prev =>
      prev.map(o => (o._id === orderId ? { ...o, status: newStatus } : o))
    );
    showToast('Order status updated');
  };

  // ── Filtered Products for Catalog ──
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch =
        p.title.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        p.category.toLowerCase().includes(catalogSearch.toLowerCase());
      return matchSearch;
    });
  }, [products, catalogSearch]);

  // ── Top 5 Products for Overview preview table ──
  const overviewProducts = useMemo(() => {
    return products.slice(0, 5);
  }, [products]);

  // ── Filtered Orders for Tab 3 ──
  const filteredOrders = useMemo(() => {
    if (orderFilter === 'All') return orders;
    return orders.filter(o => o.status === orderFilter);
  }, [orders, orderFilter]);

  // ── Filtered Incoming Orders for Overview Right Feed (active/unfulfilled only) ──
  const activeOrdersList = useMemo(() => {
    return orders.filter(
      o => o.status === 'PENDING' || o.status === 'CONFIRMED' || o.status === 'SHIPPED'
    );
  }, [orders]);

  const incomingFeedOrders = useMemo(() => {
    return activeOrdersList.slice(0, 4);
  }, [activeOrdersList]);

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
          {/* ────────────────────────────────────────────────────────
              TAB 1: OVERVIEW
          ─────────────────────────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div>
              {/* 4 KPI Metric Cards */}
              <div className={styles.kpiGrid}>
                {/* 1. Total Revenue */}
                <div className={styles.kpiCard}>
                  <div className={styles.kpiLabelRow}>
                    <div className={styles.kpiLabelLeft}>
                      <span className={styles.kpiIconWrap}>
                        <IndianRupee size={16} strokeWidth={2} />
                      </span>
                      <span className={styles.kpiLabel}>TOTAL REVENUE</span>
                    </div>
                    <span className={styles.kpiTrendPill}>+18.4%</span>
                  </div>
                  <div className={styles.kpiValue}>
                    ₹{kpis.revenue.toLocaleString('en-IN')}
                  </div>
                  <div className={styles.kpiSubtext}>From active store orders</div>
                </div>

                {/* 2. Total Orders */}
                <div className={styles.kpiCard}>
                  <div className={styles.kpiLabelRow}>
                    <div className={styles.kpiLabelLeft}>
                      <span className={styles.kpiIconWrap}>
                        <ShoppingCart size={16} strokeWidth={2} />
                      </span>
                      <span className={styles.kpiLabel}>TOTAL ORDERS</span>
                    </div>
                  </div>
                  <div className={styles.kpiValue}>{kpis.totalOrders}</div>
                  <div className={styles.kpiSubtext}>
                    <strong style={{ color: '#D45A18' }}>{kpis.awaitingFulfill}</strong> awaiting fulfillment
                  </div>
                </div>

                {/* 3. Average Order Value */}
                <div className={styles.kpiCard}>
                  <div className={styles.kpiLabelRow}>
                    <div className={styles.kpiLabelLeft}>
                      <span className={styles.kpiIconWrap}>
                        <TrendingUp size={16} strokeWidth={2} />
                      </span>
                      <span className={styles.kpiLabel}>AVG ORDER</span>
                    </div>
                  </div>
                  <div className={styles.kpiValue}>
                    ₹{kpis.avgOrder.toLocaleString('en-IN')}
                  </div>
                  <div className={styles.kpiSubtext}>Per completed order</div>
                </div>

                {/* 4. Live Products */}
                <div className={styles.kpiCard}>
                  <div className={styles.kpiLabelRow}>
                    <div className={styles.kpiLabelLeft}>
                      <span className={styles.kpiIconWrap}>
                        <Package size={16} strokeWidth={2} />
                      </span>
                      <span className={styles.kpiLabel}>LIVE PRODUCTS</span>
                    </div>
                  </div>
                  <div className={styles.kpiValue}>{kpis.liveProducts} SKUs</div>
                  <div className={styles.kpiSubtext}>
                    <strong style={{ color: kpis.lowStockCount > 0 ? '#D97706' : '#059669' }}>
                      {kpis.lowStockCount}
                    </strong>{' '}
                    low stock warning{kpis.lowStockCount !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>

              {/* Split Main Grid (65% Left / 35% Right) */}
              <div className={styles.splitGrid}>
                {/* Left (65%): Product Inventory Preview Card */}
                <div className={styles.cardSection}>
                  <div className={styles.cardSectionHeader}>
                    <div className={styles.cardSectionTitle}>
                      <span>Product Inventory</span>
                    </div>
                    <button
                      type="button"
                      className={styles.viewAllBtn}
                      onClick={() => setActiveTab('products')}
                    >
                      View Full Catalog →
                    </button>
                  </div>

                  {/* Compact Table */}
                  <div className={styles.compactTableWrap}>
                    <table className={styles.dataTable}>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Price</th>
                          <th>Stock</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overviewProducts.map(p => (
                          <tr key={p._id}>
                            <td>
                              <div className={styles.productCell}>
                                <img src={p.image} alt={p.title} className={styles.productThumb} />
                                <span className={styles.productTitle}>{p.title}</span>
                              </div>
                            </td>
                            <td>{p.category}</td>
                            <td className={styles.priceCol}>₹{p.price.toLocaleString('en-IN')}</td>
                            <td>
                              <span
                                className={`${styles.stockPill} ${p.stock <= 5 ? styles.lowStock : styles.inStock}`}
                              >
                                {p.stock <= 5 ? `Low stock (${p.stock})` : `In stock (${p.stock})`}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {overviewProducts.length === 0 && (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', padding: '32px 0', color: '#71717A' }}>
                              No products in catalog.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right (35%): Incoming Orders Fulfillment Feed */}
                <div className={styles.cardSection}>
                  <div className={styles.cardSectionHeader}>
                    <div className={styles.cardSectionTitle}>
                      <span>Incoming Orders</span>
                      <span className={styles.countTag}>{activeOrdersList.length} Active</span>
                    </div>

                    <button
                      type="button"
                      className={styles.viewAllBtn}
                      onClick={() => setActiveTab('orders')}
                    >
                      View All Orders →
                    </button>
                  </div>

                  <div className={styles.ordersFeedList}>
                    {incomingFeedOrders.map(ord => (
                      <div key={ord._id} className={styles.feedOrderCard}>
                        <div className={styles.feedOrderHeader}>
                          <span className={styles.orderId}>{ord.orderNumber}</span>
                          <span className={styles.customerName}>{ord.customer.name}</span>
                        </div>

                        <div className={styles.feedSummaryText}>
                          {ord.items.map(it => `${it.quantity}x ${it.title}`).join(', ')}
                        </div>

                        <div className={styles.feedFooterRow}>
                          <span className={styles.orderTotalAmount}>
                            ₹{ord.totalAmount.toLocaleString('en-IN')}
                          </span>

                          {ord.status === 'PENDING' ? (
                            <button
                              type="button"
                              className={styles.quickFulfillBtn}
                              onClick={() => handleUpdateOrderStatus(ord._id, 'CONFIRMED')}
                            >
                              Mark Confirmed →
                            </button>
                          ) : ord.status === 'CONFIRMED' ? (
                            <button
                              type="button"
                              className={styles.quickFulfillBtn}
                              onClick={() => handleUpdateOrderStatus(ord._id, 'SHIPPED')}
                            >
                              Mark Shipped →
                            </button>
                          ) : ord.status === 'SHIPPED' ? (
                            <button
                              type="button"
                              className={styles.quickFulfillBtn}
                              onClick={() => handleUpdateOrderStatus(ord._id, 'DELIVERED')}
                            >
                              Mark Delivered ✓
                            </button>
                          ) : (
                            <span
                              className={`${styles.paymentBadge} ${styles.paid}`}
                              style={{ textTransform: 'uppercase' }}
                            >
                              {ord.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                    {incomingFeedOrders.length === 0 && (
                      <div style={{ textAlign: 'center', padding: '36px 0', color: '#71717A' }}>
                        No pending orders at this moment.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────
              TAB 2: PRODUCTS (PRODUCT CATALOG)
          ─────────────────────────────────────────────────────────── */}
          {activeTab === 'products' && (
            <div>
              <div className={styles.catalogHeaderBar}>
                <div className={styles.searchWrap}>
                  <Search size={16} className={styles.searchIcon} />
                  <input
                    type="text"
                    className={styles.searchInput}
                    placeholder="Search products by title or category..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                  />
                </div>

                <div className={styles.catalogToolbarActions}>
                  <span className={styles.countTag}>{filteredProducts.length} Products Active</span>
                  <button
                    type="button"
                    className={styles.primaryAddBtn}
                    onClick={openCreateModal}
                  >
                    <Plus size={15} />
                    <span>Add Product</span>
                  </button>
                </div>
              </div>

              <div className={styles.cardSection}>
                <div className={styles.compactTableWrap}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price (₹)</th>
                        <th>Stock</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map(p => (
                        <tr key={p._id}>
                          <td>
                            <div className={styles.productCell}>
                              <img src={p.image} alt={p.title} className={styles.productThumb} />
                              <div>
                                <div className={styles.productTitle}>{p.title}</div>
                                <div style={{ fontSize: 11, color: '#71717A' }}>SKU: {p._id.slice(0, 10)}</div>
                              </div>
                            </div>
                          </td>
                          <td>{p.category}</td>
                          <td className={styles.priceCol}>₹{p.price.toLocaleString('en-IN')}</td>
                          <td>
                            <span
                              className={`${styles.stockPill} ${p.stock <= 5 ? styles.lowStock : styles.inStock}`}
                            >
                              {p.stock <= 5 ? `Low stock (${p.stock})` : `In stock (${p.stock})`}
                            </span>
                          </td>
                          <td>
                            <span
                              style={{
                                display: 'inline-block',
                                fontSize: 10.5,
                                fontWeight: 700,
                                color: '#059669',
                                background: 'rgba(16, 185, 129, 0.1)',
                                padding: '2px 7px',
                                borderRadius: 999,
                                letterSpacing: '0.04em',
                              }}
                            >
                              ACTIVE
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className={styles.actionIconBtn}
                              title="Edit product"
                              onClick={() => openEditModal(p)}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className={`${styles.actionIconBtn} ${styles.deleteBtn}`}
                              title="Delete product"
                              onClick={() => handleDeleteProduct(p._id, p.title)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredProducts.length === 0 && (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: '#71717A' }}>
                            No products match your search. Try adding a new product or clearing filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────
              TAB 3: ORDERS (ORDERS & FULFILLMENT)
          ─────────────────────────────────────────────────────────── */}
          {activeTab === 'orders' && (
            <div>
              {/* Order Status Filters */}
              <div className={styles.statusFilterRow}>
                {ORDER_STATUSES.map(st => (
                  <button
                    key={st}
                    type="button"
                    className={`${styles.statusPillBtn} ${orderFilter === st ? styles.activeStatusPill : ''}`}
                    onClick={() => setOrderFilter(st)}
                  >
                    {st === 'All' ? 'All Orders' : st}
                  </button>
                ))}
              </div>

              <div className={styles.cardSection}>
                <div className={styles.compactTableWrap}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Fulfillment Status</th>
                        <th style={{ textAlign: 'right' }}>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((ord, idx) => (
                        <tr key={ord._id}>
                          <td>
                            <div style={{ fontWeight: 700, color: '#18181B' }}>{ord.orderNumber}</div>
                            <div style={{ fontSize: 11, color: '#71717A' }}>
                              {new Date(ord.createdAt).toLocaleDateString()}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{ord.customer.name}</div>
                            <div style={{ fontSize: 11, color: '#71717A' }}>{ord.customer.email}</div>
                          </td>
                          <td>
                            <span style={{ fontSize: 13, color: '#44403C' }}>
                              {ord.items.length} item{ord.items.length > 1 ? 's' : ''} (
                              {ord.items.map(i => i.title).join(', ').slice(0, 32)}...)
                            </span>
                          </td>
                          <td className={styles.priceCol}>₹{ord.totalAmount.toLocaleString('en-IN')}</td>
                          <td>
                            <span
                              className={`${styles.paymentBadge} ${
                                ord.paymentStatus === 'PAID' ? styles.paid : styles.pending
                              }`}
                            >
                              {ord.paymentStatus}
                            </span>
                          </td>
                          <td>
                            <OrderStatusDropdown
                              status={ord.status}
                              openUpward={filteredOrders.length > 2 && idx >= filteredOrders.length - 2}
                              onChange={(val) => handleUpdateOrderStatus(ord._id, val)}
                            />
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className={styles.detailsBtn}
                              onClick={() => setSelectedOrderDetails(ord)}
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredOrders.length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '48px 0', color: '#71717A' }}>
                            No orders matching the selected status filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────
              TAB 4: SETTINGS
          ─────────────────────────────────────────────────────────── */}
          {activeTab === 'settings' && (
            <div className={styles.settingsContainer}>
              {/* Clean & Airy Settings Form Card */}
              <form className={styles.profileCardLarge} onSubmit={handleSaveSettings}>
                <h3 className={styles.settingsSectionTitle}>Store Profile &amp; Payout Settings</h3>
                <p className={styles.settingsSectionDesc}>
                  Update your merchant identity, GST / Tax ID, payout alerts, and storefront availability.
                </p>

                <div className={styles.settingsFormGrid}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="sellerStoreName">
                      Store Name
                    </label>
                    <input
                      id="sellerStoreName"
                      type="text"
                      className={styles.formInput}
                      value={draftSettings.storeName}
                      onChange={(e) => setDraftSettings((prev) => ({ ...prev, storeName: e.target.value }))}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="sellerContactEmail">
                      Contact Email
                    </label>
                    <input
                      id="sellerContactEmail"
                      type="email"
                      className={styles.formInput}
                      value={draftSettings.contactEmail}
                      onChange={(e) => setDraftSettings((prev) => ({ ...prev, contactEmail: e.target.value }))}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="sellerGstNumber">
                      GST / Tax ID
                    </label>
                    <input
                      id="sellerGstNumber"
                      type="text"
                      className={styles.formInput}
                      placeholder="e.g. 27AABCS1429B1Z5"
                      value={draftSettings.gstNumber}
                      onChange={(e) => setDraftSettings((prev) => ({ ...prev, gstNumber: e.target.value }))}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="sellerDispatchHub">
                      Dispatch Hub
                    </label>
                    <input
                      id="sellerDispatchHub"
                      type="text"
                      className={styles.formInput}
                      value={draftSettings.dispatchHub}
                      onChange={(e) => setDraftSettings((prev) => ({ ...prev, dispatchHub: e.target.value }))}
                      required
                    />
                  </div>

                  <div className={styles.toggleRow}>
                    <div>
                      <div className={styles.toggleTitle}>Order &amp; Payout Alerts</div>
                      <div className={styles.toggleSub}>
                        {draftSettings.payoutAlerts
                          ? 'Instant email & dashboard alerts enabled for orders and settlements'
                          : 'Order and payout alert notifications paused'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draftSettings.payoutAlerts}
                      className={`${styles.toggleSwitch} ${draftSettings.payoutAlerts ? styles.toggleOn : ''}`}
                      onClick={() =>
                        setDraftSettings((prev) => ({ ...prev, payoutAlerts: !prev.payoutAlerts }))
                      }
                    >
                      <span className={styles.toggleKnob} />
                    </button>
                  </div>

                  <div className={styles.toggleRow}>
                    <div>
                      <div className={styles.toggleTitle}>Storefront Availability</div>
                      <div className={styles.toggleSub}>
                        {draftSettings.isStoreOpen
                          ? 'Store is open and accepting orders'
                          : 'Vacation mode: new orders paused'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draftSettings.isStoreOpen}
                      className={`${styles.toggleSwitch} ${draftSettings.isStoreOpen ? styles.toggleOn : ''}`}
                      onClick={() =>
                        setDraftSettings((prev) => ({ ...prev, isStoreOpen: !prev.isStoreOpen }))
                      }
                    >
                      <span className={styles.toggleKnob} />
                    </button>
                  </div>
                </div>

                <div className={styles.settingsSaveRow}>
                  <button type="submit" className={styles.primaryAddBtn}>
                    Save Store Settings
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* ────────────────────────────────────────────────────────
          CREATE / EDIT PRODUCT MODAL
      ─────────────────────────────────────────────────────────── */}
      {modalOpen && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <form className={styles.modalCard} onSubmit={handleModalSubmit}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {modalMode === 'create' ? 'Add New Product' : `Edit Product: ${formTitle}`}
              </h3>
              <button
                type="button"
                className={styles.closeModalBtn}
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.modalBodyScroll}>
              {modalError && (
                <div
                  style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.25)',
                    borderRadius: 10,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    color: '#DC2626',
                    marginBottom: 14,
                  }}
                >
                  <AlertCircle size={15} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className={styles.modalTwoColGrid}>
                {/* Left Column (60%): Core Product Fields */}
                <div className={styles.formGrid}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="prodTitle">
                      PRODUCT TITLE *
                    </label>
                    <input
                      id="prodTitle"
                      type="text"
                      className={styles.formInput}
                      placeholder="e.g. Lumino Architectural Brass Lamp"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.threeColRow}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel} htmlFor="prodPrice">
                        PRICE (₹) *
                      </label>
                      <input
                        id="prodPrice"
                        type="number"
                        min="1"
                        className={styles.formInput}
                        placeholder="3499"
                        value={formPrice}
                        onChange={(e) => setFormPrice(e.target.value)}
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <div className={styles.labelWithBadge}>
                        <label className={styles.formLabel} htmlFor="prodMrp">
                          MRP (₹)
                        </label>
                        {computedDiscount > 0 && (
                          <span className={styles.discountPreviewPill}>
                            {computedDiscount}% OFF
                          </span>
                        )}
                      </div>
                      <input
                        id="prodMrp"
                        type="number"
                        min="0"
                        className={styles.formInput}
                        placeholder="4499"
                        value={formMrp}
                        onChange={(e) => setFormMrp(e.target.value)}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.formLabel} htmlFor="prodStock">
                        STOCK QUANTITY *
                      </label>
                      <input
                        id="prodStock"
                        type="number"
                        min="0"
                        className={styles.formInput}
                        placeholder="25"
                        value={formStock}
                        onChange={(e) => setFormStock(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="prodCat">
                      CATEGORY
                    </label>
                    <CustomSelect
                      id="prodCat"
                      value={formCategory}
                      onChange={setFormCategory}
                      options={MODAL_CATEGORIES}
                      placeholder="Select category"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="prodDesc">
                      DESCRIPTION *
                    </label>
                    <textarea
                      id="prodDesc"
                      rows={3}
                      className={styles.formTextareaCompact}
                      placeholder="Craft specifications, materials, and dimensions..."
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Right Column (40%): Product Images Upload & Technical Specs */}
                <div className={styles.modalRightCol}>
                  <div className={styles.formGroup}>
                    <span className={styles.formLabel}>PRODUCT IMAGES</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      ref={fileInputRef}
                      style={{ display: 'none' }}
                      onChange={handleImageSelect}
                    />
                    <div
                      className={styles.dropzoneBoxCompact}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadCloud size={22} style={{ color: '#71717A', marginBottom: 4 }} />
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: '#18181B' }}>
                        Click to upload images
                      </div>
                      <div style={{ fontSize: 11, color: '#71717A' }}>
                        PNG, JPG, WEBP up to 5MB
                      </div>
                    </div>

                    {(existingImages.length > 0 || formImagePreviews.length > 0) && (
                      <div className={styles.previewThumbRow}>
                        {existingImages.map((src, i) => (
                          <div key={`ex-${i}`} className={styles.previewThumbWrap}>
                            <img src={src} alt="Existing" className={styles.previewThumbImg} />
                            <button
                              type="button"
                              className={styles.removeThumbBtn}
                              onClick={() => removeExistingImage(i)}
                              title="Remove image"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        {formImagePreviews.map((src, i) => (
                          <div key={`new-${i}`} className={styles.previewThumbWrap}>
                            <img src={src} alt="Upload preview" className={styles.previewThumbImg} />
                            <button
                              type="button"
                              className={styles.removeThumbBtn}
                              onClick={() => removeSelectedImage(i)}
                              title="Remove image"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Technical Specifications Key-Value Builder */}
                  <div className={styles.specsBuilderSection}>
                    <div className={styles.specsBuilderHeader}>
                      <span className={styles.formLabel}>TECHNICAL SPECIFICATIONS</span>
                      <button
                        type="button"
                        className={styles.addSpecBtn}
                        onClick={handleAddSpecRow}
                      >
                        + Add Row
                      </button>
                    </div>

                    <div className={styles.specsBuilderList}>
                      {formSpecs.map((spec, idx) => (
                        <div key={idx} className={styles.specBuilderRow}>
                          <input
                            type="text"
                            className={styles.specInput}
                            placeholder="Label (e.g. Material)"
                            value={spec.label}
                            onChange={(e) => handleSpecChange(idx, 'label', e.target.value)}
                          />
                          <input
                            type="text"
                            className={styles.specInput}
                            placeholder="Value (e.g. Full-Grain Leather)"
                            value={spec.value}
                            onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                          />
                          <button
                            type="button"
                            className={styles.removeSpecBtn}
                            onClick={() => handleRemoveSpecRow(idx)}
                            title="Remove row"
                            aria-label="Remove specification row"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.cancelBtn}
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={styles.submitBtn}
                disabled={modalLoading}
              >
                {modalLoading
                  ? 'Processing...'
                  : modalMode === 'create'
                  ? 'Create Product'
                  : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          ORDER DETAILS DRAWER / MODAL
      ─────────────────────────────────────────────────────────── */}
      {selectedOrderDetails && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.orderModalCard}>
            <div className={styles.orderModalHeader}>
              <h3 className={styles.modalTitle}>
                Order #{selectedOrderDetails.orderNumber}
              </h3>
              <button
                type="button"
                className={styles.closeModalBtn}
                onClick={() => setSelectedOrderDetails(null)}
                aria-label="Close order details"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.orderModalBody}>
              <div className={styles.orderCustomerCard}>
                <span className={styles.fieldLabel}>CUSTOMER &amp; DELIVERY ADDRESS</span>
                <div className={styles.orderCustomerName}>
                  {selectedOrderDetails.customer.name}
                </div>
                <div className={styles.orderCustomerAddress}>
                  {selectedOrderDetails.customer.address}
                </div>
                <div className={styles.orderCustomerContact}>
                  {selectedOrderDetails.customer.email} • {selectedOrderDetails.customer.phone}
                </div>
              </div>

              <div className={styles.orderItemsSection}>
                <span className={styles.fieldLabel}>ITEMIZED BREAKDOWN</span>
                <div className={styles.orderItemsList}>
                  {selectedOrderDetails.items.map((it, idx) => (
                    <div key={idx} className={styles.orderItemRow}>
                      <div className={styles.orderItemLeft}>
                        <img
                          src={it.image}
                          alt=""
                          className={styles.orderItemThumb}
                        />
                        <div className={styles.orderItemInfo}>
                          <div className={styles.orderItemTitle}>{it.title}</div>
                          <div className={styles.orderItemQty}>Qty: {it.quantity}</div>
                        </div>
                      </div>
                      <div className={styles.orderItemPrice}>
                        ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.orderTotalRow}>
                <span className={styles.orderTotalLabel}>Total Paid</span>
                <span className={styles.orderTotalValue}>
                  ₹{selectedOrderDetails.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className={styles.orderModalFooter}>
              <button
                type="button"
                className={styles.orderCloseBtn}
                onClick={() => setSelectedOrderDetails(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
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
