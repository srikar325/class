import axios from "axios";

// One Axios instance that every request in the app will use
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Before every request, add the saved token (if there is one)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;