import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // httpOnly JWT cookie
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const url = err.config?.url || '';
    // Session expired mid-use: let AuthContext clear the user (skip for login/me probes)
    if (status === 401 && !url.startsWith('/auth/')) window.dispatchEvent(new Event('fh:unauthorized'));
    err.userMessage = err.response?.data?.message || (err.request ? 'Cannot reach the server. Check your connection.' : err.message);
    return Promise.reject(err);
  }
);

export const errMsg = (e) => e?.userMessage || e?.message || 'Something went wrong';
export default api;
