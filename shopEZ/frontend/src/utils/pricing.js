// Must match backend/utils/pricing.js
export const FREE_SHIPPING_ABOVE = 999;
export const SHIPPING_FEE = 49;

export const calcShipping = (itemsPrice) =>
  itemsPrice === 0 || itemsPrice >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;

export const formatPrice = (amount) =>
  `₹${Number(amount).toLocaleString("en-IN")}`;