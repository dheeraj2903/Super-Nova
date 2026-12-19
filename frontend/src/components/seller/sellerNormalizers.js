import { mockProducts } from '../../data/mockProducts';

export function getStoreInitials(name) {
  const words = String(name || 'Supernova Atelier')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return (words[0] || 'SN').slice(0, 2).toUpperCase();
}

export function normalizeSellerProduct(p, idx) {
  return {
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
  };
}

export function normalizeSellerOrder(ord, idx) {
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
    items: ord.items?.map((it) => ({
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
}

export function computeSellerKpis(orders, products, serverMetrics) {
  const totalRev = orders.reduce((sum, o) => sum + (o.paymentStatus === 'PAID' ? o.totalAmount : 0), 0);
  const totalOrds = orders.length;
  const awaitingFulfill = orders.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED').length;
  const avgOrderVal = totalOrds > 0 ? Math.round(totalRev / totalOrds) : 4850;
  const liveSkus = products.length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;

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
}
