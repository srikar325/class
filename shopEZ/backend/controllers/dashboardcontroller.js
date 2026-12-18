import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/user.js";

const TIMEZONE = "Asia/Kolkata";
const LOW_STOCK_LIMIT = 5;

// Cancelled orders never count as sales
const counted = { status: { $ne: "cancelled" } };

const startOfWeek = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  return d;
};

const startOfMonth = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(1);
  return d;
};

const dateFilter = (from) => (from ? { createdAt: { $gte: from } } : {});

// Revenue, number of orders and items sold since a date (or all time)
const salesSince = async (from) => {
  const [row] = await Order.aggregate([
    { $match: { ...counted, ...dateFilter(from) } },
    {
      $group: {
        _id: null,
        revenue: { $sum: "$totalPrice" },
        orders: { $sum: 1 },
        items: { $sum: { $sum: "$items.quantity" } },
      },
    },
  ]);

  return {
    revenue: row?.revenue || 0,
    orders: row?.orders || 0,
    items: row?.items || 0,
  };
};

// The 5 best selling products since a date (or all time)
const topItemsSince = (from) =>
  Order.aggregate([
    { $match: { ...counted, ...dateFilter(from) } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        name: { $first: "$items.name" },
        image: { $first: "$items.image" },
        sold: { $sum: "$items.quantity" },
        revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
      },
    },
    { $sort: { sold: -1 } },
    { $limit: 5 },
  ]);

// Sales for each of the last 7 days (days without orders show 0)
const lastSevenDays = async () => {
  const since = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);

  const rows = await Order.aggregate([
    { $match: { ...counted, createdAt: { $gte: since } } },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TIMEZONE },
        },
        revenue: { $sum: "$totalPrice" },
        orders: { $sum: 1 },
      },
    },
  ]);

  const byDay = Object.fromEntries(rows.map((r) => [r._id, r]));
  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = date.toLocaleDateString("en-CA", { timeZone: TIMEZONE });

    days.push({
      date: key,
      label: date.toLocaleDateString("en-IN", {
        weekday: "short",
        timeZone: TIMEZONE,
      }),
      revenue: byDay[key]?.revenue || 0,
      orders: byDay[key]?.orders || 0,
    });
  }

  return days;
};

// GET /api/admin/dashboard  (admin)
export const getDashboard = async (req, res) => {
  try {
    const week = startOfWeek();
    const month = startOfMonth();

    const [
      weekSales,
      monthSales,
      allSales,
      topWeek,
      topMonth,
      topAll,
      daily,
      outOfStock,
      outOfStockCount,
      lowStock,
      pendingOrders,
      customers,
      totalProducts,
    ] = await Promise.all([
      salesSince(week),
      salesSince(month),
      salesSince(null),
      topItemsSince(week),
      topItemsSince(month),
      topItemsSince(null),
      lastSevenDays(),
      Product.find({ stock: 0 })
        .sort({ updatedAt: -1 })
        .limit(50)
        .select("name category images stock"),
      Product.countDocuments({ stock: 0 }),
      Product.find({ stock: { $gt: 0, $lte: LOW_STOCK_LIMIT } })
        .sort({ stock: 1 })
        .limit(20)
        .select("name category images stock"),
      Order.countDocuments({ status: "placed" }),
      User.countDocuments({ role: "customer" }),
      Product.countDocuments(),
    ]);

    res.status(200).json({
      sales: { week: weekSales, month: monthSales, all: allSales },
      topItems: { week: topWeek, month: topMonth, all: topAll },
      daily,
      outOfStock,
      outOfStockCount,
      lowStock,
      lowStockLimit: LOW_STOCK_LIMIT,
      pendingOrders,
      customers,
      totalProducts,
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);
    res.status(500).json({ message: "Could not load the dashboard." });
  }
};