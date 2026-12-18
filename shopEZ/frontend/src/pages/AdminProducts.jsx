import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import SafeImage from "../components/safeImage.jsx";
import { getProducts, deleteProduct } from "../services/productService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import "./Pages.css";
import "./Admin.css";

const formatPrice = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;

function AdminProducts() {
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(location.state?.message || "");
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getProducts({ limit: 100 });
        setProducts(data.products);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const handleDelete = async (product) => {
    const sure = window.confirm(
      `Delete "${product.name}" and all its images? This cannot be undone.`
    );

    if (!sure) {
      return;
    }

    setError("");
    setMessage("");
    setDeletingId(product._id);

    try {
      await deleteProduct(product._id);
      setProducts((list) => list.filter((p) => p._id !== product._id));
      setMessage("Product deleted");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div className="admin-wrap">
      <div className="admin-head">
        <h2>Products</h2>
        <Link to="/admin/products/new" className="admin-btn admin-btn-primary">
          + Add product
        </Link>
      </div>

      {message && <p className="notice notice-success">{message}</p>}
      {error && <p className="notice notice-error">{error}</p>}

      <div className="admin-card">
        {loading ? (
          <p className="admin-empty">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="admin-empty">
            No products yet. Click "Add product" to create your first one.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Featured</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <SafeImage
                        src={optimizeImage(product.images[0]?.url, 200)}
                        alt={product.name}
                        className="admin-thumb"
                      />
                    </td>

                    <td>
                      <p className="cell-name">{product.name}</p>
                      <p className="cell-sub">
                        {product.category || "No category"} ·{" "}
                        {product.images.length} image
                        {product.images.length === 1 ? "" : "s"}
                      </p>
                    </td>

                    <td>{formatPrice(product.price)}</td>
                    <td>{product.stock}</td>
                    <td>{product.isFeatured ? "⭐ Yes" : "No"}</td>

                    <td>
                      <div className="row-actions">
                        <Link
                          to={`/admin/products/${product._id}/edit`}
                          className="admin-btn admin-btn-ghost admin-btn-small"
                        >
                          Edit
                        </Link>

                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-small"
                          disabled={deletingId === product._id}
                          onClick={() => handleDelete(product)}
                        >
                          {deletingId === product._id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Link to="/admin" className="page-link">
        ← Back to admin dashboard
      </Link>
    </div>
  );
}

export default AdminProducts;