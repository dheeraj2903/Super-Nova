import axios from 'axios';

const paymentApi = axios.create({
  baseURL: import.meta.env.VITE_PAYMENT_API_URL || 'http://localhost:3004/api/payments',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 6000,
});

export default paymentApi;
