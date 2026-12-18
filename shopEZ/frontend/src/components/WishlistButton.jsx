import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import "./WishlistButton.css";

// A heart button. Filled = saved.
function WishlistButton({ productId, className = "" }) {
  const { user } = useAuth();
  const { has, toggle } = useWishlist();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const saved = has(productId);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      navigate("/login");
      return;
    }

    setBusy(true);

    try {
      await toggle(productId);
    } catch {
      // the heart simply stays as it was
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className={`wish-btn ${saved ? "saved" : ""} ${className}`}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={saved}
      disabled={busy}
      onClick={handleClick}
    >
      {saved ? "♥" : "♡"}
    </button>
  );
}

export default WishlistButton;