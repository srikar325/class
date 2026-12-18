import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ProductGallery from "../components/ProductGallery.jsx";
import ProductActions from "../components/ProductActions.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { getProduct, getProducts } from "../services/productService.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import "./Pages.css";
import "./ProductDetails.css";

const formatPrice = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;

function ProductDetails() {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getProduct(id);
        setProduct(data.product);
        window.scrollTo({ top: 0 });
      } catch (err) {
        setProduct(null);
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  // Related products: same category, not this one
  useEffect(() => {
    if (!product?.category) {
      setRelated([]);
      return;
    }

    let ignore = false;

    getProducts({ category: product.category, limit: 5 })
      .then((data) => {
        if (!ignore) {
          setRelated(data.products.filter((p) => p._id !== product._id).slice(0, 4));
        }
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [product]);

  if (loading) {
    return (
      <div className="pd-wrap">
        <p className="pd-message">Loading product...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="pd-wrap">
        <p className="notice notice-error">{error || "Product not found"}</p>
        <Link to="/products" className="page-link">
          ← Back to shop
        </Link>
      </div>
    );
  }

  const hasDiscount = product.oldPrice && product.oldPrice > product.price;
  const discount = hasDiscount
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;

  return (
    <div className="pd-wrap">
      <nav className="pd-crumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        {product.category && (
          <>
            <Link to={`/products?category=${encodeURIComponent(product.category)}`}>
              {product.category}
            </Link>
            <span>/</span>
          </>
        )}
        <strong>{product.name}</strong>
      </nav>

      <div className="pd-grid">
        <ProductGallery images={product.images} name={product.name} />

        <div className="pd-info">
          {product.category && <p className="pd-category">{product.category}</p>}

          <h1>{product.name}</h1>

          <p className="pd-price">
            {formatPrice(product.price)}
            {hasDiscount && (
              <>
                <span className="pd-old">{formatPrice(product.oldPrice)}</span>
                <span className="pd-off">{discount}% off</span>
              </>
            )}
          </p>

          <p className={`pd-stock ${product.stock > 0 ? "in" : "out"}`}>
            {product.stock === 0
              ? "Out of stock"
              : product.stock <= 5
                ? `Only ${product.stock} left`
                : "In stock"}
          </p>

          <ProductActions product={product} />

          {product.description && (
            <div className="pd-description">
              <h3>About this product</h3>
              <p>{product.description}</p>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="pd-related">
          <h2>You may also like</h2>
          <div className="pd-related-grid">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default ProductDetails;