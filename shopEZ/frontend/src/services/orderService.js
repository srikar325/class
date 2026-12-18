import api from "./api.js";

export const createOrder = async (shippingAddress) =>
  (await api.post("/orders", { shippingAddress })).data;

export const getOrder = async (id) => (await api.get(`/orders/${id}`)).data;

export const getMyOrders = async () => (await api.get("/orders/my")).data;

export const cancelOrder = async (id) =>
  (await api.put(`/orders/${id}/cancel`)).data;

// Admin
export const getAllOrders = async (status = "") =>
  (await api.get("/orders/admin/all", { params: { status } })).data;

export const updateOrderStatus = async (id, status) =>
  (await api.put(`/orders/${id}/status`, { status })).data;