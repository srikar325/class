import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard.jsx";
import SafeImage from "../components/safeImage.jsx";
import { getProducts } from "../services/productService.js";
import { getCategories } from "../services/categoryService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import "./Products.css";

function Products() {
  const [params, setParams] = useSearchParams();

  // Every filter lives in the address bar
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const inStock = params.get("inStock") === "true";
  const sort = params.get("sort") || "newest";
  const page = Number(params.get("page")) || 1;

  // Text boxes the visitor is typing in
  const [search, setSearch] = useState(q);
  const [min, setMin] = useState(minPrice);
  const [max, setMax] = useState(maxPrice);

  const [products, setProducts] = useState([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Keep the boxes in step with the address (for example after a link click)
  useEffect(() => {
    setSearch(q);
    setMin(minPrice);
    setMax(maxPrice);
  }, [q, minPrice, maxPrice]);

  useEffect(() => {
    getCategories()
      .then((data) => setCategories(data.categories))
      .catch(() => {});
  }, []);

  // Load products whenever a filter in the address changes
  useEffect(() => {
    let ignore = false;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getProducts({
          q,
          category,
          minPrice,
          maxPrice,
          inStock: inStock ? "true" : "",
          sort,
          page,
          limit: 12,
        });

        if (!ignore) {
          setProducts(data.products);
          setPages(data.pages);
          setTotal(data.total);
        }
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    load();

    return () => {
      ignore = true;
    };
  }, [q, category, minPrice, maxPrice, inStock, sort, page]);

  // Change some filters. Empty values are removed from the address.
  const update = (changes) => {
    const next = new URLSearchParams(params);

    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value === false || value == null) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });

    if (!("page" in changes)) next.delete("page"); // a new filter goes back to page 1
    setParams(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    update({ q: search.trim(), minPrice: min, maxPrice: max });
  };

  const activeCategory = categories.find(
    (c) => c.name.toLowerCase() === category.toLowerCase()
  );

  const hasFilters = q || category || minPrice || maxPrice || inStock;

  return (
    <div className="shop-page">
      {/* Category banner with its Cloudinary image */}
      {activeCategory ? (
        <div className="shop-banner">
          <SafeImage
            src={optimizeImage(activeCategory.image?.url, 200)}
            alt={activeCategory.name}
            className="shop-banner-image"
            icon="🏷️"
          />
          <div>
            <h1>{activeCategory.name}</h1>
            {activeCategory.description && <p>{activeCategory.description}</p>}
          </div>
        </div>
      ) : (
        <h1 className="shop-title">
          {q ? `Results for "${q}"` : "All products"}
        </h1>
      )}

      <form className="shop-filters" onSubmit={handleSearch}>
        <input
          type="search"
          className="shop-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          aria-label="Search products"
        />

        <select
          value={category}
          onChange={(e) => update({ category: e.target.value })}
          aria-label="Category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>

        <input
          type="number"
          min="0"
          value={min}
          onChange={(e) => setMin(e.target.value)}
          placeholder="Min ₹"
          aria-label="Minimum price"
          className="shop-price"
        />

        <input
          type="number"
          min="0"
          value={max}
          onChange={(e) => setMax(e.target.value)}
          placeholder="Max ₹"
          aria-label="Maximum price"
          className="shop-price"
        />

        <select
          value={sort}
          onChange={(e) =>
            update({ sort: e.target.value === "newest" ? "" : e.target.value })
          }
          aria-label="Sort by"
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name">Name A to Z</option>
        </select>

        <label className="shop-check">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => update({ inStock: e.target.checked })}
          />
          In stock only
        </label>

        <button type="submit" className="shop-apply">
          Apply
        </button>

        {hasFilters && (
          <button
            type="button"
            className="shop-clear"
            onClick={() => setParams({})}
          >
            Clear all
          </button>
        )}
      </form>

      {error && <p className="notice notice-error">{error}</p>}

      {!loading && !error && (
        <p className="shop-count">
          {total} product{total === 1 ? "" : "s"} found
        </p>
      )}

      {loading ? (
        <p className="shop-message">Loading products...</p>
      ) : products.length === 0 && !error ? (
        <p className="shop-message">
          No products match your search. Try fewer filters.
        </p>
      ) : (
        <div className="shop-grid">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="shop-pages">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => update({ page: page - 1 })}
          >
            ← Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => update({ page: page + 1 })}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

export default Products;