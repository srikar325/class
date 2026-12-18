import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SafeImage from "../components/safeImage.jsx";
import { StatusBadge } from "../components/orderstatus.jsx";
import { getMyOrders } from "../services/orderService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import { formatPrice } from "../utils/pricing.js";
import "./Pages.css";
import "./Shop.css";
import "./MyOrders.css";

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getMyOrders();
        setOrders(data.orders);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return (
      <div className="shop-wrap">
        <p className="shop-empty">Loading your orders...</p>
      </div>
    );
  }

  return (
    <div className="shop-wrap">
      <h1 className="shop-heading">My orders</h1>

      {error && (
        <p className="notice notice-error" style={{ marginBottom: "14px" }}>
          {error}
        </p>
      )}

      {!error && orders.length === 0 ? (
        <div className="shop-empty">
          <p>You haven't placed any orders yet.</p>
          <Link to="/products" className="shop-btn">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mo-list">
          {orders.map((order) => {
            const firstItem = order.items[0];
            const more = order.items.length - 1;

            return (
              
              <Link to={`/orders/${order._id}`} className="mo-card" key={order._id}>
                <SafeImage
                  src={optimizeImage(firstItem?.image, 200)}
                  alt={firstItem?.name || "Order item"}
                  className="mo-img"
                />

                <div className="mo-info">
                  <p className="mo-name">
                    {firstItem?.name}
                    {more > 0 && <span> +{more} more</span>}
                  </p>

                  <p className="mo-meta">
                    #{order._id.slice(-8).toUpperCase()} ·{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>

                  <StatusBadge status={order.status} />
                </div>

                <div className="mo-total">
                  <strong>{formatPrice(order.totalPrice)}</strong>
                  <span>View →</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyOrders;