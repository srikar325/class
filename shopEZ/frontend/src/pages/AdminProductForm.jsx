import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ImageUploader from "../components/ImageUploader.jsx";
import ProductImageManager from "../components/ProductImageManager.jsx";
import UploadProgress from "../components/UploadProgress.jsx";
import {
  createProduct,
  getProduct,
  updateProduct,
  addProductImages,
} from "../services/productService.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import "./Pages.css";
import "./Admin.css";
import { getCategories } from "../services/categoryService.js";

const MAX_IMAGES = 8;

const emptyForm = {
  name: "",
  description: "",
  price: "",
  oldPrice: "",
  category: "",
  stock: "0",
  isFeatured: false,
};

function AdminProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [product, setProduct] = useState(null); // edit mode only
  const [newImages, setNewImages] = useState([]); // chosen, not yet uploaded
  const [loadingPage, setLoadingPage] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(null); // null = nothing uploading
  const [categoryList, setCategoryList] = useState([]);

  useEffect(() => {
    getCategories()
      .then((data) => setCategoryList(data.categories))
      .catch(() => {});
  }, []);
  // Edit mode: load the product and fill the form
  useEffect(() => {
    if (!isEdit) {
      return;
    }

    const load = async () => {
      try {
        const data = await getProduct(id);
        const p = data.product;

        setProduct(p);
        setFormData({
          name: p.name,
          description: p.description || "",
          price: String(p.price),
          oldPrice: p.oldPrice ? String(p.oldPrice) : "",
          category: p.category || "",
          stock: String(p.stock),
          isFeatured: p.isFeatured,
        });
      } catch (err) {
        setServerError(getErrorMessage(err));
      } finally {
        setLoadingPage(false);
      }
    };

    load();
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const validate = () => {
    const newErrors = {};

    if (formData.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters";
    }

    const price = Number(formData.price);
    if (formData.price === "" || Number.isNaN(price) || price < 0) {
      newErrors.price = "Enter a valid price (0 or more)";
    }

    if (formData.oldPrice !== "") {
      const oldPrice = Number(formData.oldPrice);
      if (Number.isNaN(oldPrice) || oldPrice <= price) {
        newErrors.oldPrice = "Old price must be higher than the price";
      }
    }

    const stock = Number(formData.stock);
    if (formData.stock === "" || !Number.isInteger(stock) || stock < 0) {
      newErrors.stock = "Stock must be a whole number (0 or more)";
    }

    return newErrors;
  };

  const clearPreviews = () => {
    newImages.forEach((item) => URL.revokeObjectURL(item.preview));
    setNewImages([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setServerError("");
    setSuccessMessage("");

    const newErrors = validate();
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setSaving(true);

    try {
      if (isEdit) {
        // Edit: save the text details
        const data = await updateProduct(id, {
          name: formData.name.trim(),
          description: formData.description.trim(),
          price: Number(formData.price),
          oldPrice: formData.oldPrice === "" ? null : Number(formData.oldPrice),
          category: formData.category.trim(),
          stock: Number(formData.stock),
          isFeatured: formData.isFeatured,
        });

        setProduct(data.product);
        setSuccessMessage("Product details saved");
      } else {
        // Create: send text fields and images together
        const body = new FormData();
        body.append("name", formData.name.trim());
        body.append("description", formData.description.trim());
        body.append("price", formData.price);
        body.append("category", formData.category.trim());
        body.append("stock", formData.stock);
        body.append("isFeatured", String(formData.isFeatured));

        if (formData.oldPrice !== "") {
          body.append("oldPrice", formData.oldPrice);
        }

        // The order of the files is the order of the images
        newImages.forEach((item) => body.append("images", item.file));

        setProgress(0);
        await createProduct(body, setProgress);

        clearPreviews();
        navigate("/admin/products", {
          state: { message: "Product created" },
        });
      }
    } catch (err) {
      setServerError(getErrorMessage(err));
      setProgress(null);
    } finally {
      setSaving(false);
    }
  };

  // Edit mode: upload extra images to an existing product
  const handleAddImages = async () => {
    if (newImages.length === 0) {
      return;
    }

    setServerError("");
    setSuccessMessage("");
    setSaving(true);
    setProgress(0);

    try {
      const body = new FormData();
      newImages.forEach((item) => body.append("images", item.file));

      const data = await addProductImages(id, body, setProgress);

      clearPreviews();
      setProduct(data.product);
      setSuccessMessage("Images added");
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setProgress(null);
      setSaving(false);
    }
  };

  if (loadingPage) {
    return (
      <div className="admin-wrap">
        <p className="admin-empty">Loading...</p>
      </div>
    );
  }

  if (isEdit && !product) {
    return (
      <div className="admin-wrap">
        <p className="notice notice-error">{serverError || "Product not found"}</p>
        <Link to="/admin/products" className="page-link">
          ← Back to products
        </Link>
      </div>
    );
  }

  const remainingSlots = isEdit ? MAX_IMAGES - product.images.length : MAX_IMAGES;

  return (
    <div className="admin-wrap">
      <div className="admin-head">
        <h2>{isEdit ? "Edit product" : "Add product"}</h2>
        <Link to="/admin/products" className="admin-btn admin-btn-ghost">
          ← All products
        </Link>
      </div>

      {serverError && <p className="notice notice-error">{serverError}</p>}
      {successMessage && <p className="notice notice-success">{successMessage}</p>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="admin-card">
          <h3>Product details</h3>

          <div className="form-grid">
            <div className="form-field full">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Running Sneakers"
              />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>

            <div className="form-field full">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Tell customers about this product"
              />
            </div>

            <div className="form-field">
              <label htmlFor="price">Price (₹)</label>
              <input
                type="number"
                id="price"
                name="price"
                min="0"
                value={formData.price}
                onChange={handleChange}
                placeholder="2499"
              />
              {errors.price && <p className="field-error">{errors.price}</p>}
            </div>

            <div className="form-field">
              <label htmlFor="oldPrice">Old price (₹, optional)</label>
              <input
                type="number"
                id="oldPrice"
                name="oldPrice"
                min="0"
                value={formData.oldPrice}
                onChange={handleChange}
                placeholder="3999"
              />
              {errors.oldPrice && <p className="field-error">{errors.oldPrice}</p>}
            </div>

            <div className="form-field">
              <label htmlFor="category">Category</label>
                          <input
                type="text"
                id="category"
                name="category"
                list="category-options"
                value={formData.category}
                onChange={handleChange}
                placeholder="Choose or type a category"
              />
              <datalist id="category-options">
                {categoryList.map((c) => (
                  <option key={c._id} value={c.name} />
                ))}
              </datalist>
            </div>

            <div className="form-field">
              <label htmlFor="stock">Stock</label>
              <input
                type="number"
                id="stock"
                name="stock"
                min="0"
                value={formData.stock}
                onChange={handleChange}
              />
              {errors.stock && <p className="field-error">{errors.stock}</p>}
            </div>

            <div className="form-field full">
              <label className="checkbox-row" htmlFor="isFeatured">
                <input
                  type="checkbox"
                  id="isFeatured"
                  name="isFeatured"
                  checked={formData.isFeatured}
                  onChange={handleChange}
                />
                Show this product as featured on the home page
              </label>
            </div>
          </div>
        </div>

        {/* Create mode: choose images together with the details */}
        {!isEdit && (
          <div className="admin-card">
            <h3>Images</h3>

            <ImageUploader
              files={newImages}
              onChange={setNewImages}
              maxFiles={MAX_IMAGES}
              disabled={saving}
            />

            {progress !== null && <UploadProgress percent={progress} />}
          </div>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="admin-btn admin-btn-primary"
            disabled={saving}
          >
            {saving
              ? isEdit
                ? "Saving..."
                : "Creating..."
              : isEdit
                ? "Save changes"
                : "Create product"}
          </button>

          <Link to="/admin/products" className="admin-btn admin-btn-ghost">
            Cancel
          </Link>
        </div>
      </form>

      {/* Edit mode: manage saved images */}
      {isEdit && (
        <div className="admin-card" style={{ marginTop: "22px" }}>
          <h3>Product images</h3>

          <ProductImageManager product={product} onProductChange={setProduct} />

          <h4>Add more images</h4>

          {remainingSlots > 0 ? (
            <>
              <ImageUploader
                files={newImages}
                onChange={setNewImages}
                maxFiles={remainingSlots}
                disabled={saving}
              />

              {progress !== null && <UploadProgress percent={progress} />}

              {newImages.length > 0 && (
                <div className="form-actions" style={{ marginTop: "16px" }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    disabled={saving}
                    onClick={handleAddImages}
                  >
                    {saving
                      ? "Uploading..."
                      : `Upload ${newImages.length} image${newImages.length === 1 ? "" : "s"}`}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="uploader-hint">
              This product has the maximum of {MAX_IMAGES} images. Remove one to
              add another.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminProductForm;