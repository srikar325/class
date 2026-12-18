import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import SafeImage from "../components/safeImage.jsx";
import {
  getCategories,
  createCategory,
  updateCategory,
  removeCategoryImage,
  deleteCategory,
} from "../services/categoryService.js";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import "./Pages.css";
import "./Admin.css";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(null); // the category being edited
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const inputRef = useRef(null);

  const load = async () => {
    try {
      const data = await getCategories();
      setCategories(data.categories);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    if (preview) URL.revokeObjectURL(preview);
    setEditing(null);
    setName("");
    setDescription("");
    setFile(null);
    setPreview("");
  };

  const handleFile = (e) => {
    const chosen = e.target.files[0];
    e.target.value = "";
    if (!chosen) return;

    if (!ALLOWED_TYPES.includes(chosen.type)) {
      setError("Only JPG, PNG and WEBP images are allowed");
      return;
    }

    if (chosen.size > MAX_SIZE) {
      setError("The image must be 5 MB or smaller");
      return;
    }

    setError("");
    if (preview) URL.revokeObjectURL(preview);
    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (name.trim().length < 2) {
      setError("Category name must be at least 2 characters");
      return;
    }

    const body = new FormData();
    body.append("name", name.trim());
    body.append("description", description.trim());
    if (file) body.append("image", file);

    setSaving(true);

    try {
      if (editing) {
        await updateCategory(editing._id, body);
        setMessage("Category updated");
      } else {
        await createCategory(body);
        setMessage("Category created");
      }

      resetForm();
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (category) => {
    if (preview) URL.revokeObjectURL(preview);
    setEditing(category);
    setName(category.name);
    setDescription(category.description || "");
    setFile(null);
    setPreview("");
    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRemoveImage = async (category) => {
    if (!window.confirm("Remove this image? It will be deleted from Cloudinary.")) {
      return;
    }

    try {
      const data = await removeCategoryImage(category._id);
      setCategories((list) =>
        list.map((c) => (c._id === category._id ? data.category : c))
      );
      if (editing?._id === category._id) setEditing(data.category);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (category) => {
    if (!window.confirm(`Delete "${category.name}"? Its products stay, but lose this category.`)) {
      return;
    }

    try {
      await deleteCategory(category._id);
      setCategories((list) => list.filter((c) => c._id !== category._id));
      if (editing?._id === category._id) resetForm();
      setMessage("Category deleted");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const shownImage = preview || (editing?.image?.url ? optimizeImage(editing.image.url, 300) : "");

  return (
    <div className="admin-wrap">
      <div className="admin-head">
        <h2>Categories</h2>
        <Link to="/admin" className="admin-btn admin-btn-ghost">
          ← Dashboard
        </Link>
      </div>

      {message && <p className="notice notice-success">{message}</p>}
      {error && <p className="notice notice-error">{error}</p>}

      <form className="admin-card" onSubmit={handleSubmit} noValidate>
        <h3>{editing ? `Edit "${editing.name}"` : "Add category"}</h3>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="cat-name">Name</label>
            <input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Fashion"
            />
          </div>

          <div className="form-field">
            <label htmlFor="cat-desc">Description (optional)</label>
            <input
              id="cat-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Clothes, shoes and accessories"
            />
          </div>

          <div className="form-field full">
            <label>Image (optional)</label>

            <div className="cat-image-row">
              <SafeImage
                src={shownImage}
                alt="Category preview"
                className="cat-preview"
                icon="🏷️"
              />

              <div>
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-small"
                  disabled={saving}
                  onClick={() => inputRef.current.click()}
                >
                  {shownImage ? "Choose a different image" : "Choose image"}
                </button>
                <p className="uploader-hint">JPG, PNG or WEBP, up to 5 MB.</p>
              </div>
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleFile}
            />
          </div>
        </div>

        <div className="form-actions" style={{ marginTop: "18px" }}>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? "Saving..." : editing ? "Save category" : "Add category"}
          </button>

          {editing && (
            <button type="button" className="admin-btn admin-btn-ghost" onClick={resetForm}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="admin-card">
        <h3>All categories</h3>

        {loading ? (
          <p className="admin-empty">Loading...</p>
        ) : categories.length === 0 ? (
          <p className="admin-empty">No categories yet. Add your first one above.</p>
        ) : (
          <div className="cat-grid">
            {categories.map((category) => (
              <div className="cat-card" key={category._id}>
                <SafeImage
                  src={optimizeImage(category.image?.url, 300)}
                  alt={category.name}
                  className="cat-card-image"
                  icon="🏷️"
                />

                <p className="cell-name">{category.name}</p>
                {category.description && (
                  <p className="cell-sub">{category.description}</p>
                )}

                <div className="row-actions" style={{ marginTop: "10px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-small"
                    onClick={() => startEdit(category)}
                  >
                    Edit
                  </button>

                  {category.image?.url && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-small"
                      onClick={() => handleRemoveImage(category)}
                    >
                      Remove image
                    </button>
                  )}

                  <button
                    type="button"
                    className="admin-btn admin-btn-danger admin-btn-small"
                    onClick={() => handleDelete(category)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminCategories;