import api from "./api.js";

export const getCart = async () => (await api.get("/cart")).data;

export const addToCart = async (productId, quantity = 1) =>
  (await api.post("/cart", { productId, quantity })).data;

export const updateCartItem = async (productId, quantity) =>
  (await api.put(`/cart/${productId}`, { quantity })).data;

export const removeCartItem = async (productId) =>
  (await api.delete(`/cart/${productId}`)).data;