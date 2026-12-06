import axios from 'axios';

const productApi = axios.create({
  baseURL: import.meta.env.VITE_PRODUCT_API_URL || 'http://localhost:3001/api/products',
  withCredentials: true,
  timeout: 6000,
});

export default productApi;
