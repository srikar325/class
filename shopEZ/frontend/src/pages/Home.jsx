import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";
import SafeImage from "../components/safeimage.jsx";
import ProductCard from "../components/ProductCard.jsx";
import FlashSale from "../components/flashsale.jsx";
import { getProducts } from "../services/productService.js";
import { getCategories } from "../services/categoryService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import "../components/flashsale.css";
import "../components/categories.css";
import "./Home.css";

const tickerItems = [
  "🚚 Free delivery above ₹999",
  "💵 Cash on delivery available",
  "↩️ Easy returns",
  "🔥 New deals every day",
  "⚡ Flash sale ends at midnight",
  "🔒 Safe and secure shopping",
];

const perks = [
  { icon: "🚚", title: "Free delivery", text: "On every order above ₹999" },
  { icon: "💵", title: "Cash on delivery", text: "Pay when your order arrives" },
  { icon: "↩️", title: "Easy returns", text: "Changed your mind? No stress" },
  { icon: "🔒", title: "Secure shopping", text: "Your details stay protected" },
];

function Home() {
  const { user } = useAuth();

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productError, setProductError] = useState("");
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    getCategories()
      .then((data) => setCategories(data.categories))
      .catch(() => {});
  }, []);

  // Load featured products. If none are featured, show the newest ones.
  useEffect(() => {
    const load = async () => {
      try {
        let data = await getProducts({ featured: true, limit: 8 });

        if (data.products.length === 0) {
          data = await getProducts({ limit: 8 });
        }

        setProducts(data.products);
      } catch (error) {
        setProductError("Could not load products. Is the backend running?");
      } finally {
        setLoadingProducts(false);
      }
    };

    load();
  }, []);

  return (
    <div>
      {/* ---------- Scrolling offer strip ---------- */}
      <div className="ticker" aria-label="Current offers">
        <div className="ticker-track">
          {[...tickerItems, ...tickerItems].map((text, index) => (
            <span key={index}>{text}</span>
          ))}
        </div>
      </div>

      {/* ---------- Hero ---------- */}
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="hero-text">
            <span className="hero-pill">
              {user ? `Welcome back, ${user.name}` : "New season deals are live"}
            </span>

            <h1>
              Discover. <span>Shop.</span> Repeat.
            </h1>

            <p>
              Everything you need in one place. Great prices, fast delivery and
              a checkout that takes seconds.
            </p>

            <div className="hero-actions">
              <a href="#flash-sale" className="home-btn home-btn-primary">
                ⚡ Shop flash deals
              </a>

              {!user && (
                <Link to="/signup" className="home-btn home-btn-outline">
                  Create account
                </Link>
              )}
            </div>

            <ul className="hero-trust">
              <li>🚚 Free delivery</li>
              <li>🔒 Secure payments</li>
              <li>↩️ Easy returns</li>
            </ul>
          </div>

          <div className="hero-visual">
            <SafeImage
              src="/images/hero.jpg"
              alt="Happy shopper"
              className="hero-photo"
              icon="🛍️"
              loading="eager"
            />

            <div className="float-card float-product">
              <SafeImage
                src="/images/product-1.jpg"
                alt="Running Sneakers"
                className="float-thumb"
                icon="👟"
              />
              <div>
                <p className="float-title">Running Sneakers</p>
                <p className="float-price">₹2,499</p>
              </div>
            </div>

            <div className="float-card float-rating">
              ⭐ <span>Top rated picks</span>
            </div>

            <div className="float-dark">
              <h3>Fast, secure checkout</h3>
              <p>Save your details once and pay in a few taps.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Categories ---------- */}
      <section className="home-section">
        <div className="section-head">
          <h2>Shop by category</h2>
          <Link to="/products" className="order-link">
            See all products →
          </Link>
        </div>

        {categories.length === 0 ? (
          <p className="home-note">
            Categories will appear here once the admin adds them.
          </p>
        ) : (
          <div className="cat-grid-home">
            {categories.map((category, index) => (
              <Link
                to={`/products?category=${encodeURIComponent(category.name)}`}
                className="cat-card-home"
                key={category._id}
                style={{ "--i": index }}
              >
                <SafeImage
                  src={optimizeImage(category.image?.url, 500)}
                  alt={category.name}
                  className="cat-img"
                  icon="🏷️"
                />

                <div className="cat-info">
                  <h3>{category.name}</h3>
                  <span className="cat-shop">Shop now →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ---------- Flash sale (real discounted products) ---------- */}
      <FlashSale />

      {/* ---------- Why shop with us ---------- */}
      <section className="home-section">
        <div className="perks">
          {perks.map((perk) => (
            <div className="perk" key={perk.title}>
              <div className="perk-icon">{perk.icon}</div>
              <h3>{perk.title}</h3>
              <p>{perk.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Real products from MongoDB ---------- */}
      <section className="home-section" id="deals">
        <div className="section-head">
          <h2>Deals of the day</h2>
          <Link to="/products" className="order-link">
            See all products →
          </Link>
        </div>

        {loadingProducts ? (
          <p className="home-note">Loading products...</p>
        ) : productError ? (
          <p className="home-note">{productError}</p>
        ) : products.length === 0 ? (
          <p className="home-note">
            No products yet. Add some from the admin dashboard.
          </p>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Home;