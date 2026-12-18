import mongoose from "mongoose";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { calcShipping } from "../utils/pricing.js";

const DELIVERY_DAYS = 5; // change this number to change the estimate

const estimateDelivery = () => {
  const date = new Date();
  date.setDate(date.getDate() + DELIVERY_DAYS);
  return date;
};

const clean = (value) => (typeof value === "string" ? value.trim() : "");

const ALL_STATUSES = [
  "placed",
  "processing",
  "shipped",
  "undelivered",
  "delivered",
  "cancelled",
];

// Which status an order may move to next (used by the admin).
// "undelivered" is set through its own route, because it needs a reason.
const NEXT_STATUS = {
  placed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  undelivered: ["shipped", "cancelled"],
  delivered: [],
  cancelled: [],
};

// Reads and checks the address. Returns { address } or { error }.
const readAddress = (input = {}) => {
  const address = {
    fullName: clean(input.fullName),
    phone: clean(input.phone),
    address: clean(input.address),
    city: clean(input.city),
    state: clean(input.state),
    pincode: clean(input.pincode),
  };

  if (address.fullName.length < 2) return { error: "Please enter your full name" };
  if (!/^\d{10}$/.test(address.phone)) return { error: "Phone number must be 10 digits" };
  if (address.address.length < 5) return { error: "Please enter your full address" };
  if (address.city.length < 2) return { error: "Please enter your city" };
  if (address.state.length < 2) return { error: "Please enter your state" };
  if (!/^\d{6}$/.test(address.pincode)) return { error: "Pincode must be 6 digits" };

  return { address };
};

// Gives the stock of every item in an order back to the products
const restoreStock = async (order) => {
  await Promise.all(
    order.items.map((item) =>
      Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })
    )
  );
};

const fail = (res, error, label) => {
  console.error(`${label} error:`, error.message);
  res.status(500).json({ message: "Server error. Please try again." });
};

// POST /api/orders  body: { shippingAddress: {...} }
export const createOrder = async (req, res) => {
  const reserved = []; // lines whose stock we already took

  try {
    const { address, error } = readAddress(req.body?.shippingAddress);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    const lines = (cart?.items || []).filter((item) => item.product);

    if (lines.length === 0) {
      return res.status(400).json({ message: "Your cart is empty" });
    }

    // Take the stock first. The condition "stock >= quantity" makes this safe
    // even if two customers buy the last item at the same moment.
    for (const line of lines) {
      const result = await Product.updateOne(
        { _id: line.product._id, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity } }
      );

      if (result.modifiedCount === 0) {
        const stockError = new Error(`Not enough stock for "${line.product.name}"`);
        stockError.status = 400;
        throw stockError;
      }

      reserved.push(line);
    }

    // Prices come from the database, never from the browser
    const items = lines.map((line) => ({
      product: line.product._id,
      name: line.product.name,
      price: line.product.price,
      image: line.product.images?.[0]?.url || "",
      quantity: line.quantity,
    }));

    const itemsPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingPrice = calcShipping(itemsPrice);

    const order = await Order.create({
      user: req.user._id,
      items,
      shippingAddress: address,
      paymentMethod: "COD",
      itemsPrice,
      shippingPrice,
      totalPrice: itemsPrice + shippingPrice,
      estimatedDelivery: estimateDelivery(),
    });

    await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });

    res.status(201).json({ message: "Order placed", order });
  } catch (error) {
    // Something failed: give the stock back
    await Promise.all(
      reserved.map((line) =>
        Product.updateOne({ _id: line.product._id }, { $inc: { stock: line.quantity } })
      )
    );

    if (error.status === 400) {
      return res.status(400).json({ message: error.message });
    }

    console.error("Create order error:", error.message);
    res.status(500).json({ message: "Could not place the order. Please try again." });
  }
};

// GET /api/orders/my  (the logged-in customer's orders, newest first)
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ orders });
  } catch (error) {
    fail(res, error, "Get my orders");
  }
};

// GET /api/orders/:id  (the owner or an admin)
export const getOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Order not found" });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const isOwner = String(order.user) === String(req.user._id);

    if (!isOwner && req.user.role !== "admin") {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({ order });
  } catch (error) {
    fail(res, error, "Get order");
  }
};

// PUT /api/orders/:id/cancel  (the owner, while the order is placed or processing)
export const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Order not found" });
    }

    // One atomic step: only an order that is still cancellable changes.
    // This also stops the stock being given back twice.
    const order = await Order.findOneAndUpdate(
      { _id: id, user: req.user._id, status: { $in: ["placed", "processing"] } },
      { status: "cancelled" },
      { new: true }
    );

    if (!order) {
      const exists = await Order.exists({ _id: id, user: req.user._id });

      if (!exists) {
        return res.status(404).json({ message: "Order not found" });
      }

      return res.status(400).json({
        message: "This order can no longer be cancelled",
      });
    }

    await restoreStock(order);

    res.status(200).json({ message: "Order cancelled", order });
  } catch (error) {
    fail(res, error, "Cancel order");
  }
};

// GET /api/orders/admin/all?status=placed  (admin: every order)
export const getAllOrders = async (req, res) => {
  try {
    const filter = {};
    const status = typeof req.query.status === "string" ? req.query.status : "";

    if (ALL_STATUSES.includes(status)) {
      filter.status = status;
    }

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .populate("user", "name email");

    res.status(200).json({ orders });
  } catch (error) {
    fail(res, error, "Get all orders");
  }
};

// PUT /api/orders/:id/status  body: { status }  (admin)
export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const status = req.body?.status;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!ALL_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const current = await Order.findById(id);

    if (!current) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!NEXT_STATUS[current.status].includes(status)) {
      return res.status(400).json({
        message: `An order that is "${current.status}" cannot be changed to "${status}"`,
      });
    }

    // Nobody can ship an order that has no delivery partner
    if (status === "shipped" && !current.deliveryPartner?.partnerId) {
      return res
        .status(400)
        .json({ message: "Assign a delivery partner before shipping this order" });
    }

    const changes = { status };

    if (status === "delivered") {
      changes.deliveredAt = new Date();
    }

    // Only change it if nobody changed it in the meantime
    const order = await Order.findOneAndUpdate(
      { _id: id, status: current.status },
      changes,
      { new: true }
    );

    if (!order) {
      return res.status(409).json({
        message: "This order was just changed by someone else. Please refresh.",
      });
    }

    if (status === "cancelled") {
      await restoreStock(order);
    }

    res.status(200).json({ message: "Status updated", order });
  } catch (error) {
    fail(res, error, "Update order status");
  }
};