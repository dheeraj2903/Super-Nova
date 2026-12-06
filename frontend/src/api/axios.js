import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3000/api/auth',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 3500,
});

export default api;
