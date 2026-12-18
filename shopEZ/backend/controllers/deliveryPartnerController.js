import mongoose from "mongoose";
import DeliveryPartner from "../models/DeliveryPartner.js";
import Order from "../models/Order.js";

const ACTIVE_ORDER_STATUSES = ["processing", "shipped", "undelivered"];

const isId = (value) => mongoose.Types.ObjectId.isValid(value);
const clean = (value) => (typeof value === "string" ? value.trim() : "");

const fail = (res, error, label) => {
  if (error.name === "ValidationError") {
    const messages = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  console.error(`${label} error:`, error.message);
  res.status(500).json({ message: "Server error. Please try again." });
};

// ---------- Partners ----------

// GET /api/delivery-partners
export const getPartners = async (req, res) => {
  try {
    const partners = await DeliveryPartner.find().sort({ createdAt: -1 }).lean();

    // How many open orders each partner is carrying right now
    const busy = await Order.aggregate([
      {
        $match: {
          status: { $in: ACTIVE_ORDER_STATUSES },
          "deliveryPartner.partnerId": { $ne: null },
        },
      },
      { $group: { _id: "$deliveryPartner.partnerId", count: { $sum: 1 } } },
    ]);

    const counts = Object.fromEntries(busy.map((b) => [String(b._id), b.count]));

    res.status(200).json({
      partners: partners.map((p) => ({ ...p, openOrders: counts[String(p._id)] || 0 })),
    });
  } catch (error) {
    fail(res, error, "Get partners");
  }
};

// POST /api/delivery-partners
export const createPartner = async (req, res) => {
  try {
    const body = req.body || {};
    const phone = clean(body.phone);

    if (await DeliveryPartner.exists({ phone })) {
      return res
        .status(409)
        .json({ message: "A delivery partner with this phone number already exists" });
    }

    const partner = await DeliveryPartner.create({
      name: clean(body.name),
      phone,
      vehicle: clean(body.vehicle) || "Bike",
      area: clean(body.area),
    });

    res.status(201).json({ message: "Delivery partner added", partner });
  } catch (error) {
    fail(res, error, "Create partner");
  }
};

// PUT /api/delivery-partners/:id  (turn on/off, change details)
export const updatePartner = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(404).json({ message: "Delivery partner not found" });
    }

    const partner = await DeliveryPartner.findById(req.params.id);

    if (!partner) {
      return res.status(404).json({ message: "Delivery partner not found" });
    }

    const body = req.body || {};

    if (body.name !== undefined) partner.name = clean(body.name);
    if (body.phone !== undefined) partner.phone = clean(body.phone);
    if (body.vehicle !== undefined) partner.vehicle = clean(body.vehicle);
    if (body.area !== undefined) partner.area = clean(body.area);
    if (body.isActive !== undefined) partner.isActive = body.isActive === true;

    await partner.save();

    res.status(200).json({ message: "Delivery partner updated", partner });
  } catch (error) {
    fail(res, error, "Update partner");
  }
};

// DELETE /api/delivery-partners/:id
export const deletePartner = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(404).json({ message: "Delivery partner not found" });
    }

    const open = await Order.countDocuments({
      "deliveryPartner.partnerId": req.params.id,
      status: { $in: ACTIVE_ORDER_STATUSES },
    });

    if (open > 0) {
      return res.status(400).json({
        message: `This partner has ${open} open order${open === 1 ? "" : "s"}. Turn them off instead of deleting.`,
      });
    }

    const partner = await DeliveryPartner.findByIdAndDelete(req.params.id);

    if (!partner) {
      return res.status(404).json({ message: "Delivery partner not found" });
    }

    res.status(200).json({ message: "Delivery partner deleted" });
  } catch (error) {
    fail(res, error, "Delete partner");
  }
};

// ---------- Orders ----------

// PUT /api/orders/:id/partner  body: { partnerId }
export const assignPartner = async (req, res) => {
  try {
    const { id } = req.params;
    const { partnerId } = req.body || {};

    if (!isId(id)) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!isId(partnerId)) {
      return res.status(400).json({ message: "Choose a delivery partner" });
    }

    const partner = await DeliveryPartner.findById(partnerId);

    if (!partner || !partner.isActive) {
      return res.status(400).json({ message: "That delivery partner is not available" });
    }

    const order = await Order.findOneAndUpdate(
      { _id: id, status: { $in: ACTIVE_ORDER_STATUSES } },
      {
        $set: {
          deliveryPartner: {
            partnerId: partner._id,
            name: partner.name,
            phone: partner.phone,
          },
        },
      },
      { new: true }
    );

    if (!order) {
      return res.status(400).json({
        message:
          "A partner can only be assigned while the order is processing, shipped or undelivered",
      });
    }

    res.status(200).json({ message: "Partner assigned", order });
  } catch (error) {
    fail(res, error, "Assign partner");
  }
};

// PUT /api/orders/:id/failed  body: { reason }
export const markDeliveryFailed = async (req, res) => {
  try {
    const { id } = req.params;
    const reason = clean(req.body?.reason);

    if (!isId(id)) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (reason.length < 3 || reason.length > 200) {
      return res
        .status(400)
        .json({ message: "Please give a reason (3 to 200 characters)" });
    }

    const current = await Order.findById(id);

    if (!current) {
      return res.status(404).json({ message: "Order not found" });
    }

    const order = await Order.findOneAndUpdate(
      { _id: id, status: "shipped" },
      {
        $set: { status: "undelivered" },
        $push: {
          deliveryAttempts: {
            partnerName: current.deliveryPartner?.name || "Unknown",
            reason,
            at: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!order) {
      return res.status(400).json({
        message: "Only an order that is shipped can be marked as not delivered",
      });
    }

    res.status(200).json({ message: "Marked as not delivered", order });
  } catch (error) {
    fail(res, error, "Mark delivery failed");
  }
};