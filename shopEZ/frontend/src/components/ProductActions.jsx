import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import WishlistButton from "./WishlistButton.jsx";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import { formatPrice } from "../utils/pricing.js";
import "../pages/Shop.css";
import "./ProductActions.css";

const MAX_QTY = 10;
const TOAST_SECONDS = 6;

// Quantity box, Add to cart, wishlist heart and the "added" popup
function ProductActions({ product }) {
  const { user } = useAuth();
  const { cart, addItem } = useCart();
  const navigate = useNavigate();

  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [toast, setToast] = useState(null); // { qty } while the popup is open
  const [justAdded, setJustAdded] = useState(false); // button shows "Added"
  const toastTimer = useRef(null);
  const buttonTimer = useRef(null);

  const max = Math.min(product.stock, MAX_QTY);
  const image = product.images?.[0]?.url;

  // Clear timers when the page closes
  useEffect(() => {
    return () => {
      clearTimeout(toastTimer.current);
      clearTimeout(buttonTimer.current);
    };
  }, []);

  const closeToast = () => {
    clearTimeout(toastTimer.current);
    setToast(null);
  };

  const handleAdd = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    setError("");
    setBusy(true);

    try {
      await addItem(product._id, qty);

      // Show the popup, and hide it again after a few seconds
      setToast({ qty });
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), TOAST_SECONDS * 1000);

      // Button says "Added" for 2 seconds
      setJustAdded(true);
      clearTimeout(buttonTimer.current);
      buttonTimer.current = setTimeout(() => setJustAdded(false), 2000);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pa-box">
      {product.stock === 0 ? (
        <div className="pa-row">
          <p className="pa-note" style={{ margin: 0 }}>
            This product is currently unavailable.
          </p>
          <WishlistButton productId={product._id} />
        </div>
      ) : (
        <div className="pa-row">
          <div className="qty">
            <button
              type="button"
              disabled={qty <= 1}
              onClick={() => setQty(qty - 1)}
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span>{qty}</span>
            <button
              type="button"
              disabled={qty >= max}
              onClick={() => setQty(qty + 1)}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <button
            type="button"
            className={`shop-btn ${justAdded ? "pa-added" : ""}`}
            disabled={busy}
            onClick={handleAdd}
          >
            {busy ? "Adding..." : justAdded ? "✓ Added" : "🛒 Add to cart"}
          </button>

          <WishlistButton productId={product._id} />
        </div>
      )}

      {error && <p className="pa-error">{error}</p>}

      {/* Popup that tells the customer the item is in the cart */}
      {toast && (
        <div className="cart-toast" role="status" aria-live="polite">
          <button
            type="button"
            className="cart-toast-close"
            aria-label="Close"
            onClick={closeToast}
          >
            ✕
          </button>

          <div className="cart-toast-top">
            <span className="cart-toast-tick">✓</span>

            {image && (
              <img
                src={optimizeImage(image, 120)}
                alt=""
                className="cart-toast-img"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            )}

            <div className="cart-toast-text">
              <p className="cart-toast-title">Added to cart</p>
              <p className="cart-toast-name">
                {product.name} × {toast.qty}
              </p>
              <p className="cart-toast-sub">
                Your cart now has {cart.count} item{cart.count === 1 ? "" : "s"}
                {cart.subtotal > 0 && <> · {formatPrice(cart.subtotal)}</>}
              </p>
            </div>
          </div>

          <div className="cart-toast-actions">
            <Link to="/cart" className="cart-toast-view">
              View cart
            </Link>
            <button type="button" className="cart-toast-continue" onClick={closeToast}>
              Continue shopping
            </button>
          </div>

          <div className="cart-toast-bar">
            <span style={{ animationDuration: `${TOAST_SECONDS}s` }} />
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductActions;