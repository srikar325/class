import api from "./api.js";

export const getPartners = async () => (await api.get("/delivery-partners")).data;

export const addPartner = async (data) =>
  (await api.post("/delivery-partners", data)).data;

export const updatePartner = async (id, data) =>
  (await api.put(`/delivery-partners/${id}`, data)).data;

export const deletePartner = async (id) =>
  (await api.delete(`/delivery-partners/${id}`)).data;

// Put a partner on an order
export const assignPartner = async (orderId, partnerId) =>
  (await api.put(`/orders/${orderId}/partner`, { partnerId })).data;

// Record that the delivery did not reach the customer
export const markFailed = async (orderId, reason) =>
  (await api.put(`/orders/${orderId}/failed`, { reason })).data;