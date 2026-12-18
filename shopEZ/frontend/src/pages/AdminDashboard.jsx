import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SafeImage from "../components/safeImage.jsx";
import { getDashboard } from "../services/dashboardservice.js";
import { updateProduct } from "../services/productService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import { formatPrice } from "../utils/pricing.js";
import "./Pages.css";
import "./Admin.css";
import "./dashboard.css";

const RANGES = [
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "all", label: "All time" },
];

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [range, setRange] = useState("month");
  const [restockQty, setRestockQty] = useState({}); // product id -> typed number
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    try {
      const result = await getDashboard();
      setData(result);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Adds the typed number to a product's current stock
  const handleRestock = async (product) => {
    const qty = Number(restockQty[product._id]);

    if (!Number.isInteger(qty) || qty < 1) {
      setError("Enter a whole number of 1 or more to restock");
      return;
    }

    setError("");
    setMessage("");
    setBusyId(product._id);

    try {
      await updateProduct(product._id, { stock: product.stock + qty });
      setMessage(`Added ${qty} to "${product.name}"`);
      setRestockQty((q) => ({ ...q, [product._id]: "" }));
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  if (loading) {
    return (
      <div className="dash-wrap">
        <p className="dash-empty">Loading dashboard...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="dash-wrap">
        <p className="notice notice-error">{error || "Could not load the dashboard"}</p>
      </div>
    );
  }

  const { sales, topItems, daily, outOfStock, lowStock } = data;
  const maxDay = Math.max(...daily.map((d) => d.revenue), 1);
  const top = topItems[range];

  const stockRow = (product, kind) => (
    <div className="stock-row" key={product._id}>
      <SafeImage
        src={optimizeImage(product.images?.[0]?.url, 120)}
        alt={product.name}
        className="top-thumb"
      />

      <div className="top-info">
        <p className="top-name">{product.name}</p>
        <p className="top-sub">
          <span className={`stock-pill ${kind}`}>
            {kind === "out" ? "Out of stock" : `Only ${product.stock} left`}
          </span>{" "}
          {product.category}
        </p>

        <div className="stock-actions">
          <input
            type="number"
            min="1"
            className="stock-input"
            placeholder="+ qty"
            aria-label={`Quantity to add to ${product.name}`}
            value={restockQty[product._id] || ""}
            onChange={(e) =>
              setRestockQty((q) => ({ ...q, [product._id]: e.target.value }))
            }
            onKeyDown={(e) => e.key === "Enter" && handleRestock(product)}
          />
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-small"
            disabled={busyId === product._id}
            onClick={() => handleRestock(product)}
          >
            {busyId === product._id ? "..." : "Restock"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dash-wrap">
      <div className="dash-head">
        <div>
          <h1>Dashboard</h1>
          <p>Cancelled orders are not counted in sales.</p>
        </div>

        <div className="dash-links">
          <Link to="/admin/orders" className="admin-btn admin-btn-primary">
            🧾 Orders
          </Link>
          <Link to="/admin/products" className="admin-btn admin-btn-ghost">
            📦 Products
          </Link>
          <Link to="/admin/categories" className="admin-btn admin-btn-ghost">
            🏷️ Categories
          </Link>
          <Link to="/admin/delivery-partners" className="admin-btn admin-btn-ghost">
            🛵 Delivery partners
          </Link>
        </div>
      </div>

      {message && (
        <p className="notice notice-success" style={{ marginBottom: "14px" }}>
          {message}
        </p>
      )}
      {error && (
        <p className="notice notice-error" style={{ marginBottom: "14px" }}>
          {error}
        </p>
      )}

      {/* ---------- Number cards ---------- */}
      <div className="dash-cards">
        <div className="dash-card hero">
          <p className="dash-card-label">Sales this week</p>
          <p className="dash-card-value">{formatPrice(sales.week.revenue)}</p>
          <p className="dash-card-sub">
            {sales.week.orders} order{sales.week.orders === 1 ? "" : "s"} ·{" "}
            {sales.week.items} item{sales.week.items === 1 ? "" : "s"}
          </p>
        </div>

        <div className="dash-card hero">
          <p className="dash-card-label">Sales this month</p>
          <p className="dash-card-value">{formatPrice(sales.month.revenue)}</p>
          <p className="dash-card-sub">
            {sales.month.orders} order{sales.month.orders === 1 ? "" : "s"} ·{" "}
            {sales.month.items} item{sales.month.items === 1 ? "" : "s"}
          </p>
        </div>

        <div className="dash-card">
          <p className="dash-card-label">Orders to process</p>
          <p className="dash-card-value">{data.pendingOrders}</p>
          <p className="dash-card-sub">
            <Link to="/admin/orders" className="order-link">
              Open orders →
            </Link>
          </p>
        </div>

        <div className={`dash-card ${data.outOfStockCount > 0 ? "alert" : ""}`}>
          <p className="dash-card-label">Out of stock</p>
          <p className="dash-card-value">{data.outOfStockCount}</p>
          <p className="dash-card-sub">
            of {data.totalProducts} products · {data.customers} customers
          </p>
        </div>
      </div>

      {/* ---------- Chart and top items ---------- */}
      <div className="dash-grid">
        <section className="dash-panel">
          <div className="dash-panel-head">
            <h2>Sales, last 7 days</h2>
          </div>

          <div className="chart">
            {daily.map((day) => (
              <div className="chart-col" key={day.date} title={`${day.orders} orders`}>
                <span className="chart-amount">
                  {day.revenue > 0 ? formatPrice(day.revenue) : ""}
                </span>
                <div
                  className={`chart-bar ${day.revenue === 0 ? "zero" : ""}`}
                  style={{ height: `${Math.max((day.revenue / maxDay) * 75, 2)}%` }}
                />
                <span className="chart-day">{day.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <h2>Top selling items</h2>

            <div className="dash-tabs">
              {RANGES.map((r) => (
                <button
                  type="button"
                  key={r.key}
                  className={`dash-tab ${range === r.key ? "active" : ""}`}
                  onClick={() => setRange(r.key)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {top.length === 0 ? (
            <p className="dash-empty">No sales in this period yet.</p>
          ) : (
            <ol className="top-list">
              {top.map((item, index) => (
                <li className="top-item" key={item._id || item.name}>
                  <span className="top-rank">{index + 1}</span>

                  <SafeImage
                    src={optimizeImage(item.image, 120)}
                    alt={item.name}
                    className="top-thumb"
                  />

                  <div className="top-info">
                    <p className="top-name">{item.name}</p>
                    <p className="top-sub">{formatPrice(item.revenue)} earned</p>
                  </div>

                  <span className="top-sold">{item.sold} sold</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {/* ---------- Out of stock ---------- */}
      <section className="dash-panel stock-section">
        <div className="dash-panel-head">
          <h2>🚨 Out of stock: restock these</h2>
          <span className="top-sub">
            {data.outOfStockCount} product{data.outOfStockCount === 1 ? "" : "s"}
          </span>
        </div>

        {outOfStock.length === 0 ? (
          <p className="dash-empty">Nothing is out of stock. 🎉</p>
        ) : (
          <div className="stock-grid">{outOfStock.map((p) => stockRow(p, "out"))}</div>
        )}
      </section>

      {/* ---------- Running low ---------- */}
      <section className="dash-panel stock-section">
        <div className="dash-panel-head">
          <h2>⚠️ Running low (5 or fewer left)</h2>
        </div>

        {lowStock.length === 0 ? (
          <p className="dash-empty">No products are running low.</p>
        ) : (
          <div className="stock-grid">{lowStock.map((p) => stockRow(p, "low"))}</div>
        )}
      </section>
    </div>
  );
}

export default AdminDashboard;