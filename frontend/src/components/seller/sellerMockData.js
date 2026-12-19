import { mockProducts } from '../../data/mockProducts';

// Fallback demo orders for testing and zero-break guarantee
export const INITIAL_DEMO_ORDERS = [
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

export const MODAL_CATEGORIES = ['Electronics', 'Audio', 'Footwear', 'Bags', 'Home Decor', 'Accessories', 'Lighting', 'Apparel'];
export const ORDER_STATUSES = ['All', 'PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
export const STATUS_OPTIONS = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const getMockSellerProducts = () =>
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
