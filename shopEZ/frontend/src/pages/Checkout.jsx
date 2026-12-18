import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import SafeImage from "../components/safeImage.jsx";
import { useAuth } from "../context/authContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { createOrder } from "../services/orderService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import { calcShipping, formatPrice } from "../utils/pricing.js";
import "./Pages.css";
import "./Admin.css";
import "./Shop.css";

function Checkout() {
  const { user } = useAuth();
  const { cart, cartReady, refreshCart } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: user.name,
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [placing, setPlacing] = useState(false);

  if (!cartReady) {
    return (
      <div className="shop-wrap">
        <p className="shop-empty">Loading...</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  const shipping = calcShipping(cart.subtotal);
  const total = cart.subtotal + shipping;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validate = () => {
    const next = {};

    if (form.fullName.trim().length < 2) next.fullName = "Enter your full name";
    if (!/^\d{10}$/.test(form.phone.trim())) next.phone = "Phone number must be 10 digits";
    if (form.address.trim().length < 5) next.address = "Enter your full address";
    if (form.city.trim().length < 2) next.city = "Enter your city";
    if (form.state.trim().length < 2) next.state = "Enter your state";
    if (!/^\d{6}$/.test(form.pincode.trim())) next.pincode = "Pincode must be 6 digits";

    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const next = validate();
    setErrors(next);

    if (Object.keys(next).length > 0) {
      return;
    }

    setPlacing(true);

    try {
      const data = await createOrder({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
      });
navigate(`/order-success/${data.order._id}`, { replace: true });
      refreshCart(); // the server emptied the cart
    } catch (err) {
      setServerError(getErrorMessage(err));
      refreshCart();
      setPlacing(false);
    }
  };

  const field = (name, label, props = {}) => (
    <div className={`form-field ${props.full ? "full" : ""}`}>
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        value={form[name]}
        onChange={handleChange}
        disabled={placing}
        {...props.input}
      />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="shop-wrap">
      <h1 className="shop-heading">Checkout</h1>

      {serverError && (
        <p className="notice notice-error" style={{ marginBottom: "14px" }}>
          {serverError} <Link to="/cart">Back to cart</Link>
        </p>
      )}

      <div className="cart-layout">
        <form className="admin-card" onSubmit={handleSubmit} noValidate style={{ margin: 0 }}>
          <h3>Delivery address</h3>

          <div className="form-grid">
            {field("fullName", "Full name", { full: true })}
            {field("phone", "Phone (10 digits)", { input: { inputMode: "numeric", maxLength: 10 } })}
            {field("pincode", "Pincode", { input: { inputMode: "numeric", maxLength: 6 } })}
            {field("address", "Address", { full: true })}
            {field("city", "City")}
            {field("state", "State")}
          </div>

          <h3 style={{ marginTop: "26px" }}>Payment</h3>
          <p className="summary-note" style={{ marginTop: 0 }}>
            💵 Cash on delivery. You pay when the order arrives.
          </p>

          <button type="submit" className="shop-btn" disabled={placing} style={{ marginTop: "20px" }}>
            {placing ? "Placing order..." : `Place order · ${formatPrice(total)}`}
          </button>
        </form>

        <aside className="summary">
          <h3>Your items</h3>

          {cart.items.map(({ product, quantity }) => (
            <div className="summary-row" key={product._id} style={{ alignItems: "center" }}>
              <SafeImage
                src={optimizeImage(product.images?.[0]?.url, 120)}
                alt={product.name}
                className="cart-img"
                style={{ width: "46px", height: "46px", fontSize: "18px" }}
              />
              <span style={{ flex: 1 }}>
                {product.name} × {quantity}
              </span>
              <span>{formatPrice(product.price * quantity)}</span>
            </div>
          ))}

          <div className="summary-row" style={{ marginTop: "14px" }}>
            <span>Items</span>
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
        </aside>
      </div>
    </div>
  );
}

export default Checkout;