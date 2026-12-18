import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { StatusBadge, STATUS_LABELS } from "../components/orderstatus.jsx";
import { getAllOrders, updateOrderStatus } from "../services/orderService.js";
import {
  getPartners,
  assignPartner,
  markFailed,
} from "../services/deliveryservice.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import { formatPrice } from "../utils/pricing.js";
import "./Pages.css";
import "./Admin.css";

const FILTERS = ["", "placed", "processing", "shipped", "undelivered", "delivered", "cancelled"];

// Which status an order may move to next (the server checks this too)
const NEXT_STATUS = {
  placed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  undelivered: ["shipped", "cancelled"],
  delivered: [],
  cancelled: [],
};

// Orders that have a partner on them
const WITH_PARTNER = ["processing", "shipped", "undelivered"];

const REASONS = [
  "Customer not available",
  "Phone not reachable",
  "Wrong or incomplete address",
  "Customer refused the order",
  "Other",
];

const DAY = 24 * 60 * 60 * 1000;

const labelOf = (status) =>
  STATUS_LABELS?.[status] || status[0].toUpperCase() + status.slice(1);

// Is the order past its arrival date and still not delivered?
const isLate = (order) => {
  if (!WITH_PARTNER.includes(order.status)) return false;

  const due = order.estimatedDelivery
    ? new Date(order.estimatedDelivery).getTime()
    : new Date(order.createdAt).getTime() + 5 * DAY;

  return Date.now() > due;
};

// ---------- Filter button styles ----------
const tabStyle = {
  padding: "8px 18px",
  fontFamily: "inherit",
  fontSize: "13.5px",
  fontWeight: 600,
  color: "#ea580c",
  background: "#fff",
  border: "2px solid #fdba74",
  borderRadius: "999px",
  cursor: "pointer",
};

const tabActiveStyle = {
  ...tabStyle,
  color: "#fff",
  background: "linear-gradient(135deg, #ea580c, #f59e0b)",
  border: "2px solid transparent",
  boxShadow: "0 6px 14px rgba(234, 88, 12, 0.3)",
};

// ---------- Table styles ----------
const tableCss = `
.ao-table-wrap { overflow-x: auto; }
.ao-table { width: 100%; border-collapse: collapse; font-size: 14px; }
.ao-table th { padding: 10px 12px; font-size: 12px; font-weight: 700; letter-spacing: 0.6px; text-align: left; text-transform: uppercase; color: #78716c; border-bottom: 1px solid #fde4cf; }
.ao-table td { padding: 14px 12px; vertical-align: top; border-bottom: 1px solid #fde4cf; }
.ao-table tbody tr:last-child td { border-bottom: none; }
.ao-table tbody tr:hover { background: #fffaf5; }
.ao-link { font-weight: 700; color: #ea580c; text-decoration: none; }
.ao-link:hover { text-decoration: underline; }
.ao-name { font-weight: 600; color: #1c1917; }
.ao-sub { margin-top: 2px; font-size: 12.5px; color: #78716c; }
.ao-item { font-size: 13.5px; color: #292524; }
.ao-item + .ao-item { margin-top: 4px; }
.ao-item span { color: #78716c; }
.ao-nowrap { white-space: nowrap; }
.ao-price { font-weight: 700; color: #1c1917; }
.ao-select { max-width: 170px; padding: 8px 12px; font-family: inherit; font-size: 13px; color: #1c1917; background: #fdf3ea; border: 2px solid transparent; border-radius: 10px; cursor: pointer; }
.ao-select:focus { outline: none; background: #fff; border-color: #f97316; }
.ao-select:disabled { opacity: 0.6; cursor: not-allowed; }
.ao-late { display: inline-block; margin-top: 6px; padding: 2px 10px; font-size: 11.5px; font-weight: 700; color: #b3261e; background: #fdecea; border-radius: 999px; }
.ao-partner { font-weight: 600; color: #1c1917; }
.ao-fail-btn { margin-top: 8px; padding: 6px 12px; font-family: inherit; font-size: 12.5px; font-weight: 600; color: #b3261e; background: #fff; border: 2px solid #fecaca; border-radius: 999px; cursor: pointer; }
.ao-fail-btn:hover { background: #fdecea; }
.ao-fail-box { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; padding: 10px; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; }
.ao-fail-box input { padding: 7px 10px; font-family: inherit; font-size: 13px; border: 2px solid #fdba74; border-radius: 8px; }
.ao-fail-row { display: flex; gap: 6px; }
.ao-attempt { margin-top: 8px; font-size: 12.5px; color: #b45309; }
`;

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [partners, setPartners] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");

  // The order whose "not delivered" box is open
  const [failingId, setFailingId] = useState("");
  const [reasonChoice, setReasonChoice] = useState(REASONS[0]);
  const [reasonText, setReasonText] = useState("");

  const load = async (status) => {
    setLoading(true);
    setError("");

    try {
      const data = await getAllOrders(status);
      setOrders(data.orders);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
  }, [filter]);

  // Only partners who are switched on can be given orders
  useEffect(() => {
    getPartners()
      .then((data) => setPartners(data.partners.filter((p) => p.isActive)))
      .catch(() => {});
  }, []);

  // Keep the customer details, update only what the server changed
  const patchOrder = (updated) =>
    setOrders((list) =>
      list.map((o) =>
        o._id === updated._id
          ? {
              ...o,
              status: updated.status,
              deliveryPartner: updated.deliveryPartner,
              deliveryAttempts: updated.deliveryAttempts,
              deliveredAt: updated.deliveredAt,
            }
          : o
      )
    );

  const run = async (order, action, successText) => {
    setError("");
    setMessage("");
    setBusyId(order._id);

    try {
      const data = await action();
      patchOrder(data.order);
      setMessage(successText);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  const code = (order) => `#${order._id.slice(-8).toUpperCase()}`;

  const changeStatus = (order, status) => {
    if (!status) return;

    if (status === "shipped" && !order.deliveryPartner?.partnerId) {
      setError("Assign a delivery partner before shipping this order");
      return;
    }

    if (
      status === "cancelled" &&
      !window.confirm("Cancel this order? The stock will be given back.")
    ) {
      return;
    }

    run(order, () => updateOrderStatus(order._id, status), `Order ${code(order)} is now ${labelOf(status)}`);
  };

  const handleAssign = (order, partnerId) => {
    if (!partnerId) return;

    run(order, () => assignPartner(order._id, partnerId), `Partner assigned to order ${code(order)}`);
  };

  const openFailBox = (order) => {
    setFailingId(order._id);
    setReasonChoice(REASONS[0]);
    setReasonText("");
  };

  const submitFailed = async (order) => {
    const reason = reasonChoice === "Other" ? reasonText.trim() : reasonChoice;

    if (reason.length < 3) {
      setError("Please type the reason");
      return;
    }

    await run(order, () => markFailed(order._id, reason), `Order ${code(order)} marked as not delivered`);
    setFailingId("");
  };

  return (
    <div className="admin-wrap">
      <style>{tableCss}</style>

      <div className="admin-head">
        <h2>Orders</h2>

        <div className="row-actions">
          <Link to="/admin/delivery-partners" className="admin-btn admin-btn-primary">
            🛵 Delivery partners
          </Link>
          <Link to="/admin" className="admin-btn admin-btn-ghost">
            ← Dashboard
          </Link>
        </div>
      </div>

      {message && <p className="notice notice-success">{message}</p>}
      {error && <p className="notice notice-error">{error}</p>}

      {/* Filter buttons */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "16px" }}>
        {FILTERS.map((status) => (
          <button
            key={status || "all"}
            type="button"
            style={filter === status ? tabActiveStyle : tabStyle}
            onClick={() => setFilter(status)}
          >
            {status === "" ? "All" : labelOf(status)}
          </button>
        ))}
      </div>

      <div className="admin-card">
        {loading ? (
          <p className="admin-empty">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="admin-empty">No orders found.</p>
        ) : (
          <div className="ao-table-wrap">
            <table className="ao-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Delivery</th>
                  <th>Change to</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => {
                  const partner = order.deliveryPartner;
                  const hasPartner = Boolean(partner?.partnerId);
                  const lastAttempt = order.deliveryAttempts?.at(-1);

                  return (
                    <tr key={order._id}>
                      <td>
                        <Link to={`/orders/${order._id}`} className="ao-link">
                          {code(order)}
                        </Link>
                      </td>

                      <td>
                        <p className="ao-name">{order.user?.name || "Deleted user"}</p>
                        {order.user?.email && <p className="ao-sub">{order.user.email}</p>}
                        <p className="ao-sub">📞 {order.shippingAddress?.phone}</p>
                      </td>

                      <td>
                        {order.items.map((item) => (
                          <p className="ao-item" key={`${order._id}-${item.product}-${item.name}`}>
                            {item.name} <span>× {item.quantity}</span>
                          </p>
                        ))}
                      </td>

                      <td className="ao-nowrap">
                        {new Date(order.createdAt).toLocaleDateString("en-IN")}
                      </td>

                      <td className="ao-nowrap ao-price">{formatPrice(order.totalPrice)}</td>

                      <td>
                        <StatusBadge status={order.status} />
                        {isLate(order) && <p className="ao-late">⚠ Late</p>}
                      </td>

                      {/* Delivery partner column */}
                      <td>
                        {hasPartner && (
                          <>
                            <p className="ao-partner">🛵 {partner.name}</p>
                            <p className="ao-sub">📞 {partner.phone}</p>
                          </>
                        )}

                        {WITH_PARTNER.includes(order.status) ? (
                          <select
                            className="ao-select"
                            value=""
                            disabled={busyId === order._id}
                            onChange={(e) => handleAssign(order, e.target.value)}
                            aria-label="Assign delivery partner"
                            style={{ marginTop: hasPartner ? "8px" : 0 }}
                          >
                            <option value="">{hasPartner ? "Change partner..." : "Assign partner..."}</option>
                            {partners.map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.name} ({p.openOrders} open)
                              </option>
                            ))}
                          </select>
                        ) : order.status === "delivered" && hasPartner ? null : (
                          !hasPartner && <span className="ao-sub">—</span>
                        )}

                        {order.status === "shipped" && failingId !== order._id && (
                          <div>
                            <button type="button" className="ao-fail-btn" onClick={() => openFailBox(order)}>
                              Not delivered
                            </button>
                          </div>
                        )}

                        {failingId === order._id && (
                          <div className="ao-fail-box">
                            <select
                              className="ao-select"
                              value={reasonChoice}
                              onChange={(e) => setReasonChoice(e.target.value)}
                              aria-label="Reason"
                            >
                              {REASONS.map((r) => (
                                <option key={r}>{r}</option>
                              ))}
                            </select>

                            {reasonChoice === "Other" && (
                              <input
                                value={reasonText}
                                onChange={(e) => setReasonText(e.target.value)}
                                placeholder="Type the reason"
                                maxLength={200}
                              />
                            )}

                            <div className="ao-fail-row">
                              <button
                                type="button"
                                className="admin-btn admin-btn-danger admin-btn-small"
                                disabled={busyId === order._id}
                                onClick={() => submitFailed(order)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="admin-btn admin-btn-ghost admin-btn-small"
                                onClick={() => setFailingId("")}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}

                        {order.status === "undelivered" && lastAttempt && (
                          <p className="ao-attempt">
                            ❗ {lastAttempt.reason}
                            <br />
                            Assign a partner, then choose Shipped to try again.
                          </p>
                        )}
                      </td>

                      <td>
                        {NEXT_STATUS[order.status].length === 0 ? (
                          <span className="ao-sub">No changes</span>
                        ) : (
                          <select
                            className="ao-select"
                            value=""
                            disabled={busyId === order._id}
                            onChange={(e) => changeStatus(order, e.target.value)}
                            aria-label="Change order status"
                          >
                            <option value="">Choose...</option>
                            {NEXT_STATUS[order.status].map((next) => (
                              <option key={next} value={next}>
                                {labelOf(next)}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminOrders;