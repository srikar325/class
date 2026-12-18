import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

const MAX_QTY = 10; // most of one product per order

// Loads the cart with full product details, in a shape React can use
const loadCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");

  // Products deleted by the admin are quietly left out
  const items = (cart?.items || [])
    .filter((item) => item.product)
    .map((item) => ({ product: item.product, quantity: item.quantity }));

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return { items, subtotal, count };
};

const readQuantity = (value, fallback = 1) => {
  const qty = Math.floor(Number(value ?? fallback));
  return Number.isNaN(qty) ? 0 : qty;
};

const fail = (res, error, label) => {
  console.error(`${label} error:`, error.message);
  res.status(500).json({ message: "Server error. Please try again." });
};

// GET /api/cart
export const getCart = async (req, res) => {
  try {
    res.status(200).json({ cart: await loadCart(req.user._id) });
  } catch (error) {
    fail(res, error, "Get cart");
  }
};

// POST /api/cart  body: { productId, quantity }  (adds to what is already there)
export const addToCart = async (req, res) => {
  try {
    const { productId } = req.body || {};
    const qty = readQuantity(req.body?.quantity);

    if (!mongoose.Types.ObjectId.isValid(productId) || qty < 1) {
      return res.status(400).json({ message: "Invalid product or quantity" });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.stock === 0) {
      return res.status(400).json({ message: "This product is out of stock" });
    }

    const cart =
      (await Cart.findOne({ user: req.user._id })) ||
      new Cart({ user: req.user._id, items: [] });

    const existing = cart.items.find((i) => String(i.product) === String(productId));
    const newQty = (existing?.quantity || 0) + qty;
    const limit = Math.min(product.stock, MAX_QTY);

    if (newQty > limit) {
      return res.status(400).json({
        message: `You can have at most ${limit} of this product in your cart`,
      });
    }

    if (existing) {
      existing.quantity = newQty;
    } else {
      cart.items.push({ product: productId, quantity: qty });
    }

    await cart.save();

    res.status(200).json({ cart: await loadCart(req.user._id) });
  } catch (error) {
    fail(res, error, "Add to cart");
  }
};

// PUT /api/cart/:productId  body: { quantity }  (sets an exact quantity)
export const updateCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const qty = readQuantity(req.body?.quantity, 0);

    if (!mongoose.Types.ObjectId.isValid(productId) || qty < 1) {
      return res.status(400).json({ message: "Invalid product or quantity" });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const limit = Math.min(product.stock, MAX_QTY);

    if (qty > limit) {
      return res.status(400).json({
        message: `You can have at most ${limit} of this product in your cart`,
      });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    const item = cart?.items.find((i) => String(i.product) === String(productId));

    if (!item) {
      return res.status(404).json({ message: "This product is not in your cart" });
    }

    item.quantity = qty;
    await cart.save();

    res.status(200).json({ cart: await loadCart(req.user._id) });
  } catch (error) {
    fail(res, error, "Update cart");
  }
};

// DELETE /api/cart/:productId
export const removeCartItem = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product" });
    }

    await Cart.updateOne(
      { user: req.user._id },
      { $pull: { items: { product: productId } } }
    );

    res.status(200).json({ cart: await loadCart(req.user._id) });
  } catch (error) {
    fail(res, error, "Remove from cart");
  }
};

// DELETE /api/cart
export const clearCart = async (req, res) => {
  try {
    await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
    res.status(200).json({ cart: await loadCart(req.user._id) });
  } catch (error) {
    fail(res, error, "Clear cart");
  }
};