import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SafeImage from "../components/safeImage.jsx";
import { OrderTracker, StatusBadge } from "../components/orderstatus.jsx";
import { useAuth } from "../context/authContext.jsx";
import { getOrder, cancelOrder } from "../services/orderService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import { formatPrice } from "../utils/pricing.js";
import "./Pages.css";
import "./Shop.css";

const DAY = 24 * 60 * 60 * 1000;

const box = (color, background, border) => ({
  marginBottom: "16px",
  padding: "12px 14px",
  fontSize: "14px",
  fontWeight: 500,
  lineHeight: 1.5,
  color,
  background,
  borderLeft: `4px solid ${border}`,
  borderRadius: "12px",
});

function OrderDetails() {
  const { id } = useParams();
  const { user } = useAuth();

  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getOrder(id);
        setOrder(data.order);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm("Cancel this order? This cannot be undone.")) {
      return;
    }

    setError("");
    setMessage("");
    setCancelling(true);

    try {
      const data = await cancelOrder(id);
      setOrder(data.order);
      setMessage("Your order has been cancelled.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="shop-wrap">
        <p className="shop-empty">Loading order...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="shop-wrap">
        <p className="notice notice-error">{error || "Order not found"}</p>
        <Link to="/orders" className="page-link">
          ← Back to my orders
        </Link>
      </div>
    );
  }

  const a = order.shippingAddress;
  const isOwner = String(order.user) === String(user.id);
  const canCancel = isOwner && ["placed", "processing"].includes(order.status);

  const justPlaced =
    order.status === "placed" &&
    Date.now() - new Date(order.createdAt).getTime() < 2 * 60 * 1000;

  // Arrival date. Older orders have none saved, so we use 5 days after the order date.
  const arrival = new Date(
    order.estimatedDelivery || new Date(order.createdAt).getTime() + 5 * DAY
  );
  const showArrival = ["placed", "processing", "shipped"].includes(order.status);

  const partner = order.deliveryPartner;
  const hasPartner = Boolean(partner?.name);
  const lastAttempt = order.deliveryAttempts?.at(-1);

  // Past the arrival date and still on its way
  const late =
    ["processing", "shipped", "undelivered"].includes(order.status) &&
    Date.now() > arrival.getTime();

  return (
    <div className="shop-wrap">
      <h1 className="shop-heading">
        {justPlaced ? "Thank you! Your order is placed 🎉" : "Order details"}
      </h1>

      <p style={{ marginBottom: "10px", color: "#57534e", fontSize: "14px" }}>
        Order #{order._id.slice(-8).toUpperCase()} ·{" "}
        {new Date(order.createdAt).toLocaleString("en-IN")} ·{" "}
        <StatusBadge status={order.status} />
      </p>

      {showArrival && (
        <p style={{ marginBottom: "14px", fontSize: "15px", fontWeight: 600, color: "#ea580c" }}>
          🚚 Arriving by{" "}
          {arrival.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
      )}

      {order.status === "delivered" && order.deliveredAt && (
        <p style={{ marginBottom: "14px", fontSize: "15px", fontWeight: 600, color: "#16a34a" }}>
          ✅ Delivered on{" "}
          {new Date(order.deliveredAt).toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
      )}

      {/* Who is delivering it */}
      {hasPartner && ["shipped", "undelivered"].includes(order.status) && (
        <p style={box("#1e3a8a", "#eff6ff", "#3b82f6")}>
          🛵 Your delivery partner is <strong>{partner.name}</strong>
          {partner.phone && <> · 📞 {partner.phone}</>}
        </p>
      )}

      {/* Delivery failed */}
      {order.status === "undelivered" && (
        <p style={box("#92400e", "#fffbeb", "#f59e0b")}>
          ⚠️ We could not deliver your order
          {lastAttempt?.reason && <>: <strong>{lastAttempt.reason}</strong></>}. We
          will try again soon. Please keep your phone on
          {a.phone && <> ({a.phone})</>} and make sure the address is correct.
        </p>
      )}

      {/* Running late */}
      {late && order.status !== "undelivered" && (
        <p style={box("#9a3412", "#fff7ed", "#ea580c")}>
          ⏰ Sorry, your order is taking longer than expected. We are following up
          with the delivery team and will get it to you as soon as we can.
        </p>
      )}

      {message && (
        <p className="notice notice-success" style={{ marginBottom: "16px" }}>
          {message}
        </p>
      )}
      {error && (
        <p className="notice notice-error" style={{ marginBottom: "16px" }}>
          {error}
        </p>
      )}

      <OrderTracker status={order.status} />

      <div className="cart-layout">
        <div className="cart-list">
          {order.items.map((item) => (
            <div className="cart-item" key={`${item.product}-${item.name}`}>
              <SafeImage
                src={optimizeImage(item.image, 200)}
                alt={item.name}
                className="cart-img"
              />
              <div className="cart-info">
                <h3>
                  {item.product ? (
                    <Link to={`/products/${item.product}`}>{item.name}</Link>
                  ) : (
                    item.name
                  )}
                </h3>
                <p className="cart-price">
                  {formatPrice(item.price)} × {item.quantity}
                </p>
              </div>
              <span className="cart-line-total">
                {formatPrice(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <aside className="summary">
          <h3>Delivery address</h3>
          <p className="summary-note" style={{ marginTop: 0, color: "#57534e" }}>
            {a.fullName}
            <br />
            {a.address}, {a.city}, {a.state} {a.pincode}
            <br />
            📞 {a.phone}
          </p>

          <h3 style={{ marginTop: "18px" }}>Payment</h3>
          <p className="summary-note" style={{ marginTop: 0 }}>
            Cash on delivery
          </p>

          <div className="summary-row" style={{ marginTop: "16px" }}>
            <span>Items</span>
            <span>{formatPrice(order.itemsPrice)}</span>
          </div>
          <div className="summary-row">
            <span>Delivery</span>
            <span>
              {order.shippingPrice === 0 ? "Free" : formatPrice(order.shippingPrice)}
            </span>
          </div>
          <div className="summary-row summary-total">
            <span>Total</span>
            <span>{formatPrice(order.totalPrice)}</span>
          </div>

          <Link to="/orders" className="shop-btn">
            View my orders
          </Link>

          <Link
            to="/products"
            className="shop-btn"
            style={{
              marginTop: "10px",
              color: "#ea580c",
              background: "#fff",
              border: "2px solid #fdba74",
              boxShadow: "none",
            }}
          >
            Continue shopping
          </Link>

          {canCancel && (
            <button
              type="button"
              className="cart-remove"
              style={{ display: "block", margin: "16px auto 0" }}
              disabled={cancelling}
              onClick={handleCancel}
            >
              {cancelling ? "Cancelling..." : "Cancel this order"}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}

export default OrderDetails;