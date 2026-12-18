import { useState } from "react";
import { Link } from "react-router-dom";
import SafeImage from "../components/safeImage.jsx";
import { useCart } from "../context/CartContext.jsx";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import {
  calcShipping,
  formatPrice,
  FREE_SHIPPING_ABOVE,
} from "../utils/pricing.js";
import "./Shop.css";

const MAX_QTY = 10;

function Cart() {
  const { cart, cartReady, updateItem, removeItem } = useCart();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const run = async (productId, action) => {
    setError("");
    setBusyId(productId);

    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  if (!cartReady) {
    return (
      <div className="shop-wrap">
        <p className="shop-empty">Loading your cart...</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="shop-wrap">
        <h1 className="shop-heading">Your cart</h1>
        <div className="shop-empty">
          <p>Your cart is empty.</p>
          <Link to="/products" className="shop-btn">
            Start shopping
          </Link>
        </div>
      </div>
    );
  }

  const shipping = calcShipping(cart.subtotal);
  const total = cart.subtotal + shipping;

  return (
    <div className="shop-wrap">
      <h1 className="shop-heading">Your cart ({cart.count})</h1>

      {error && <p className="notice notice-error" style={{ marginBottom: "14px" }}>{error}</p>}

      <div className="cart-layout">
        <div className="cart-list">
          {cart.items.map(({ product, quantity }) => {
            const limit = Math.min(product.stock, MAX_QTY);
            const busy = busyId === product._id;

            return (
              <div className="cart-item" key={product._id}>
                <SafeImage
                  src={optimizeImage(product.images?.[0]?.url, 200)}
                  alt={product.name}
                  className="cart-img"
                />

                <div className="cart-info">
                  <h3>
                    <Link to={`/products/${product._id}`}>{product.name}</Link>
                  </h3>
                  <p className="cart-price">{formatPrice(product.price)}</p>

                  {quantity > product.stock && (
                    <p className="cart-warn">
                      Only {product.stock} left. Please lower the quantity.
                    </p>
                  )}

                  <div className="cart-controls">
                    <div className="qty">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={busy || quantity <= 1}
                        onClick={() => run(product._id, () => updateItem(product._id, quantity - 1))}
                      >
                        −
                      </button>
                      <span>{quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={busy || quantity >= limit}
                        onClick={() => run(product._id, () => updateItem(product._id, quantity + 1))}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      className="cart-remove"
                      disabled={busy}
                      onClick={() => run(product._id, () => removeItem(product._id))}
                    >
                      Remove
                    </button>

                    <span className="cart-line-total">
                      {formatPrice(product.price * quantity)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="summary">
          <h3>Order summary</h3>

          <div className="summary-row">
            <span>Items ({cart.count})</span>
            <span>{formatPrice(cart.subtotal)}</span>
          </div>

          <div className="summary-row">
            <span>Delivery</span>
            <span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
          </div>

          <div className="summary-row summary-total">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>

          {shipping > 0 && (
            <p className="summary-note">
              Add {formatPrice(FREE_SHIPPING_ABOVE - cart.subtotal)} more for free delivery.
            </p>
          )}

          <Link to="/checkout" className="shop-btn">
            Proceed to checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}

export default Cart;