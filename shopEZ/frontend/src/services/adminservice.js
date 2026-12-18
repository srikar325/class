import api from "./api.js";

// Asks the backend to confirm that the logged-in user is an admin
export const getAdminPing = async () => {
  const response = await api.get("/admin/ping");
  return response.data;
};

// Sales numbers, top items and stock alerts
export const getDashboard = async () => {
  const response = await api.get("/admin/dashboard");
  return response.data;
};