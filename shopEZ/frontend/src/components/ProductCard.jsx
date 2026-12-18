import { Link } from "react-router-dom";
import SafeImage from "./safeImage.jsx"; // use your exact file name
import WishlistButton from "./WishlistButton.jsx";
import { optimizeImage } from "../utils/imageUrl.js";
import "./ProductCard.css";

const formatPrice = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;

// One product card. The first image is the main image.
function ProductCard({ product }) {
  const mainUrl = product.images?.[0]?.url;

  const hasDiscount = product.oldPrice && product.oldPrice > product.price;
  const discount = hasDiscount
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;

  return (
    <div className="pcard">
      <Link to={`/products/${product._id}`} className="pcard-link">
        <div className="pcard-image-wrap">
          <SafeImage
            src={optimizeImage(mainUrl, 500)}
            alt={product.name}
            className="pcard-image"
          />

          {hasDiscount && <span className="pcard-badge">-{discount}%</span>}

          {product.stock === 0 && (
            <span className="pcard-soldout">Out of stock</span>
          )}
        </div>

        <div className="pcard-body">
          <h3>{product.name}</h3>
          {product.category && (
            <p className="pcard-category">{product.category}</p>
          )}

          <p className="pcard-price">
            {formatPrice(product.price)}
            {hasDiscount && <span>{formatPrice(product.oldPrice)}</span>}
          </p>
        </div>
      </Link>

      <WishlistButton productId={product._id} className="on-card" />
    </div>
  );
}

export default ProductCard;