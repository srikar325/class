import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SafeImage from "./safeimage.jsx";
import { getProducts } from "../services/productService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import "./flashsale.css";

const formatPrice = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;

// Time left until midnight tonight, as { h, m, s }
const timeLeftToday = () => {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);

  const total = Math.max(Math.floor((midnight - now) / 1000), 0);

  return {
    h: Math.floor(total / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
};

const two = (n) => String(n).padStart(2, "0");

function FlashSale() {
  const [products, setProducts] = useState([]);
  const [time, setTime] = useState(timeLeftToday());

  // Countdown, updated every second
  useEffect(() => {
    const timer = setInterval(() => setTime(timeLeftToday()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Products that have a real discount, biggest discount first
  useEffect(() => {
    let ignore = false;

    getProducts({ limit: 100 })
      .then((data) => {
        if (ignore) return;

        const deals = data.products
          .filter((p) => p.oldPrice && p.oldPrice > p.price && p.stock > 0)
          .map((p) => ({
            ...p,
            discount: Math.round((1 - p.price / p.oldPrice) * 100),
          }))
          .sort((a, b) => b.discount - a.discount)
          .slice(0, 8);

        setProducts(deals);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, []);

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="flash" id="flash-sale">
      <div className="flash-glow flash-glow-a" />
      <div className="flash-glow flash-glow-b" />

      <div className="flash-inner">
        <div className="flash-head">
          <div>
            <h2>
              <span className="flash-bolt">⚡</span> Flash Sale
            </h2>
            <p>Big discounts. Gone when the clock hits zero.</p>
          </div>

          <div className="flash-timer" aria-label="Time left in today's sale">
            <span className="flash-timer-label">Ends in</span>
            <div className="flash-box">
              <strong>{two(time.h)}</strong>
              <small>hrs</small>
            </div>
            <span className="flash-colon">:</span>
            <div className="flash-box">
              <strong>{two(time.m)}</strong>
              <small>min</small>
            </div>
            <span className="flash-colon">:</span>
            <div className="flash-box flash-box-live">
              <strong>{two(time.s)}</strong>
              <small>sec</small>
            </div>
          </div>
        </div>

        <div className="flash-row">
          {products.map((product, index) => {
            const low = product.stock <= 10;
            const fill = Math.min((product.stock / 20) * 100, 100);

            return (
              <Link
                to={`/products/${product._id}`}
                className="flash-card"
                key={product._id}
                style={{ "--i": index }}
              >
                <div className="flash-img-wrap">
                  <SafeImage
                    src={optimizeImage(product.images?.[0]?.url, 400)}
                    alt={product.name}
                    className="flash-img"
                  />
                  <span className="flash-off">-{product.discount}%</span>
                </div>

                <div className="flash-body">
                  <h3>{product.name}</h3>

                  <p className="flash-price">
                    {formatPrice(product.price)}
                    <span>{formatPrice(product.oldPrice)}</span>
                  </p>

                  <p className="flash-save">
                    You save {formatPrice(product.oldPrice - product.price)}
                  </p>

                  <div className="flash-stock">
                    <div className="flash-stock-bar">
                      <div
                        className={`flash-stock-fill ${low ? "low" : ""}`}
                        style={{ width: `${fill}%` }}
                      />
                    </div>
                    <small>{low ? `🔥 Only ${product.stock} left` : "Selling fast"}</small>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default FlashSale;