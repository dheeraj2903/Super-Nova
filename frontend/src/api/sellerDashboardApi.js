import axios from 'axios';

// Dedicated Axios instance for the seller-dashboard microservice (port 3007)
const sellerDashboardApi = axios.create({
  baseURL: import.meta.env.VITE_SELLER_DASHBOARD_API_URL || 'http://localhost:3007/api/seller/dashboard',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 5000,
});

// Fetch seller KPIs: { sales, revenue, topProducts }
export const getMetrics = () => sellerDashboardApi.get('/metrics');

// Fetch filtered orders containing the seller's products
export const getOrders = () => sellerDashboardApi.get('/orders');

// Fetch products owned by the authenticated seller
export const getProducts = () => sellerDashboardApi.get('/products');

export default sellerDashboardApi;
