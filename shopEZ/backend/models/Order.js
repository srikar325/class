import mongoose from "mongoose";

// A copy of the product at the time of purchase
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

// One failed delivery attempt
const attemptSchema = new mongoose.Schema(
  {
    partnerName: { type: String, default: "" },
    reason: { type: String, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: { type: [orderItemSchema], required: true },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    paymentMethod: { type: String, enum: ["COD"], default: "COD" },
    itemsPrice: { type: Number, required: true },
    shippingPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true },

    // When the order is expected to arrive, and when it really did
    estimatedDelivery: { type: Date },
    deliveredAt: { type: Date },

    // A copy of the partner's details, so old orders never change
    deliveryPartner: {
      partnerId: { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryPartner" },
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
    },

    // History of failed deliveries
    deliveryAttempts: { type: [attemptSchema], default: [] },

    status: {
      type: String,
      enum: ["placed", "processing", "shipped", "undelivered", "delivered", "cancelled"],
      default: "placed",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);