import { useRef, useState } from "react";
import SafeImage from "./safeImage.jsx";
import { optimizeImage } from "../utils/imageUrl.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import {
  removeProductImage,
  reorderProductImages,
  replaceProductImage,
} from "../services/productService.js";
import "./ImageUploader.css";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

// Shows the images already saved on a product, with main / reorder /
// replace / remove buttons. "onProductChange" receives the updated product.
function ProductImageManager({ product, onProductChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const replaceInputRef = useRef(null);
  const replaceTarget = useRef("");

  const images = product.images;

  // Runs one backend action, then shows the updated product
  const run = async (action) => {
    setError("");
    setBusy(true);

    try {
      const data = await action();
      onProductChange(data.product);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const saveOrder = (newImages) =>
    run(() =>
      reorderProductImages(
        product._id,
        newImages.map((image) => image.publicId)
      )
    );

  const makeMain = (index) => {
    const copy = [...images];
    const [item] = copy.splice(index, 1);
    copy.unshift(item);
    saveOrder(copy);
  };

  const move = (index, direction) => {
    const target = index + direction;

    if (target < 0 || target >= images.length) {
      return;
    }

    const copy = [...images];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    saveOrder(copy);
  };

  const remove = (image) => {
    const sure = window.confirm(
      "Remove this image? It will also be deleted from Cloudinary."
    );

    if (sure) {
      run(() => removeProductImage(product._id, image.publicId));
    }
  };

  const startReplace = (image) => {
    replaceTarget.current = image.publicId;
    replaceInputRef.current.click();
  };

  const handleReplaceFile = (e) => {
    const file = e.target.files[0];
    e.target.value = "";

    if (!file) {
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed");
      return;
    }

    if (file.size > MAX_SIZE) {
      setError("The image must be 5 MB or smaller");
      return;
    }

    const formData = new FormData();
    formData.append("publicId", replaceTarget.current);
    formData.append("image", file);

    run(() => replaceProductImage(product._id, formData));
  };

  return (
    <div>
      {error && <p className="notice notice-error">{error}</p>}

      {images.length === 0 ? (
        <p className="uploader-hint">
          This product has no images yet. Add some below.
        </p>
      ) : (
        <>
          <div className="img-grid">
            {images.map((image, index) => (
              <div className="img-tile" key={image.publicId}>
                <SafeImage
                  src={optimizeImage(image.url, 300)}
                  alt={`${product.name} ${index + 1}`}
                  className="img-tile-photo"
                />

                {index === 0 && <span className="img-tile-badge">Main</span>}

                <div className="img-tile-actions">
                  {index > 0 && (
                    <button
                      type="button"
                      className="img-btn"
                      title="Make main image"
                      aria-label="Make main image"
                      disabled={busy}
                      onClick={() => makeMain(index)}
                    >
                      ★
                    </button>
                  )}

                  <button
                    type="button"
                    className="img-btn"
                    title="Move left"
                    aria-label="Move left"
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ◀
                  </button>

                  <button
                    type="button"
                    className="img-btn"
                    title="Move right"
                    aria-label="Move right"
                    disabled={busy || index === images.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ▶
                  </button>

                  <button
                    type="button"
                    className="img-btn"
                    title="Replace image"
                    aria-label="Replace image"
                    disabled={busy}
                    onClick={() => startReplace(image)}
                  >
                    ⟳
                  </button>

                  <button
                    type="button"
                    className="img-btn img-btn-danger"
                    title="Remove image"
                    aria-label="Remove image"
                    disabled={busy}
                    onClick={() => remove(image)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="uploader-hint">
            {busy
              ? "Saving..."
              : "The first image is the main image shown on product cards."}
          </p>
        </>
      )}

      {/* Hidden file picker used by the Replace button */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={handleReplaceFile}
      />
    </div>
  );
}

export default ProductImageManager;