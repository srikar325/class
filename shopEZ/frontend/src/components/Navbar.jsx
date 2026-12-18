import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import "./Navbar.css";

function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const { products: wishlist } = useWishlist();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false); // phone menu
  const [profileOpen, setProfileOpen] = useState(false); // profile dropdown
  const [searchText, setSearchText] = useState("");
  const profileRef = useRef(null);

  // Close the dropdown when you click outside it or press Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const closeAll = () => {
    setMenuOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    logout();
    closeAll();
    navigate("/");
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const text = searchText.trim();
    navigate(text ? `/products?q=${encodeURIComponent(text)}` : "/products");
    closeAll();
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {/* The logo takes you home */}
        <Link to="/" className="navbar-logo" onClick={closeAll}>
          Shop<span>EZ</span>
        </Link>

        <form className="navbar-search" onSubmit={handleSearch} role="search">
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
          />
          <button type="submit" aria-label="Search">
            🔍
          </button>
        </form>

        {/* Menu button, only visible on phones */}
        <button
          type="button"
          className="navbar-toggle"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <nav className={`navbar-links ${menuOpen ? "open" : ""}`}>
          <Link to="/products" onClick={closeAll}>
            Shop
          </Link>

          <Link to="/wishlist" className="nav-icon-link" aria-label="Wishlist" onClick={closeAll}>
            ♡
            {wishlist.length > 0 && <span className="nav-badge">{wishlist.length}</span>}
          </Link>
         <Link to="/cart" className="nav-icon-link" aria-label="Cart" onClick={closeAll}>
            🛒
{cart.count > 0 && (
  <span className="nav-badge" key={cart.count}>
    {cart.count}
  </span>
)}
          </Link>
          {user ? (
            <div className="nav-profile" ref={profileRef}>
              <button
                type="button"
                className="nav-avatar-btn"
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen(!profileOpen)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                </svg>
              </button>

              {profileOpen && (
                <div className="profile-menu">
                  <div className="profile-menu-head">
                    <p className="profile-menu-name">{user.name}</p>
                    <p className="profile-menu-email">{user.email}</p>
                  </div>

                  <Link to="/account" onClick={closeAll}>
                    👤 My account
                  </Link>

                  <Link to="/orders" onClick={closeAll}>
                    📦 My orders
                  </Link>

                  {user.role === "admin" && (
                    <>
                      <Link to="/admin" onClick={closeAll}>
                        🛠️ Admin dashboard
                      </Link>
                      <Link to="/admin/orders" onClick={closeAll}>
                        🧾 Manage orders
                      </Link>
                    </>
                  )}

                  <button
                    type="button"
                    className="profile-menu-logout"
                    onClick={handleLogout}
                  >
                    🚪 Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" onClick={closeAll}>
                Log in
              </Link>
              <Link to="/signup" className="nav-cta" onClick={closeAll}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;