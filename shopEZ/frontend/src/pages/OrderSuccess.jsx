import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getOrder } from "../services/orderService.js";
import { formatPrice } from "../utils/pricing.js";
import "./OrderSuccess.css";

const REDIRECT_SECONDS = 6;
const DAY = 24 * 60 * 60 * 1000;

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

// Small burst of dots around the tick
const DOTS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 360) / 12;
  const radians = (angle * Math.PI) / 180;

  return {
    dx: Math.cos(radians) * 78,
    dy: Math.sin(radians) * 78,
    color: ["#ea580c", "#f59e0b", "#22c55e", "#fb923c"][i % 4],
  };
});

function OrderSuccess() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [failed, setFailed] = useState(false);
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);

  // Load the order
  useEffect(() => {
    getOrder(id)
      .then((data) => setOrder(data.order))
      .catch(() => setFailed(true));
  }, [id]);

  // Count down once the order is loaded
  useEffect(() => {
    if (!order) return;

    const timer = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [order]);

  // When the countdown ends, go to all products
  useEffect(() => {
    if (order && seconds <= 0) {
      navigate("/products", { replace: true });
    }
  }, [order, seconds, navigate]);

  // Older orders have no saved date, so we estimate from the order date
  const arrival = order
    ? order.estimatedDelivery || new Date(order.createdAt).getTime() + 5 * DAY
    : null;

  return (
    <div className="os-page">
      <div className="os-card">
        <div className="os-icon">
          {DOTS.map((dot, i) => (
            <span
              key={i}
              className="os-dot"
              style={{ "--dx": `${dot.dx}px`, "--dy": `${dot.dy}px`, "--c": dot.color }}
            />
          ))}

          <svg className="os-check" viewBox="0 0 52 52" aria-hidden="true">
            <circle className="os-check-circle" cx="26" cy="26" r="24" fill="none" />
            <path className="os-check-mark" fill="none" d="M14 27l8 8 16-17" />
          </svg>
        </div>

        <h1>Order placed!</h1>

        {failed && (
          <>
            <p className="os-sub">
              Your order was placed, but we could not load its details right now.
            </p>
            <div className="os-actions">
              <Link to="/products" className="os-btn os-btn-primary">
                Continue shopping
              </Link>
            </div>
          </>
        )}

        {order && (
          <>
            <p className="os-sub">
              Order #{order._id.slice(-8).toUpperCase()} · {formatPrice(order.totalPrice)} · Cash on delivery
            </p>

            <div className="os-arrival">
              <span>🚚 Arriving by</span>
              <strong>{formatDate(arrival)}</strong>
            </div>

            <div className="os-actions">
              <Link to="/products" className="os-btn os-btn-primary">
                Continue shopping
              </Link>
              <Link to={`/orders/${order._id}`} className="os-btn os-btn-ghost">
                View order details
              </Link>
            </div>

            <p className="os-redirect">
              Taking you to all products in {Math.max(seconds, 0)}s...
            </p>
            <div className="os-progress">
              <span style={{ animationDuration: `${REDIRECT_SECONDS}s` }} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default OrderSuccess;