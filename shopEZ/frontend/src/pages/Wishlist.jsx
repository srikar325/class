import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import "./Shop.css";
import "./Products.css";

function Wishlist() {
  const { products, ready } = useWishlist();

  if (!ready) {
    return (
      <div className="shop-wrap">
        <p className="shop-empty">Loading your wishlist...</p>
      </div>
    );
  }

  return (
    <div className="shop-wrap">
      <h1 className="shop-heading">My wishlist ({products.length})</h1>

      {products.length === 0 ? (
        <div className="shop-empty">
          <p>You haven't saved anything yet. Tap the ♡ on a product to save it.</p>
          <Link to="/products" className="shop-btn">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="shop-grid">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Wishlist;