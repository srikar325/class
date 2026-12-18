import { useEffect, useRef, useState } from "react";
import "./ImageUploader.css";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

// Lets the admin pick several images, preview them, reorder them, choose
// the main one (the first) and remove any. Nothing is uploaded here.
// "files" is a list of { id, file, preview } kept by the parent page.
function ImageUploader({ files, onChange, maxFiles = 8, disabled = false }) {
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);
  const filesRef = useRef(files);

  // Free the browser memory used by previews when this component goes away
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    return () => {
      filesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, []);

  const addFiles = (fileList) => {
    setError("");

    const problems = [];
    const valid = [];

    Array.from(fileList).forEach((file) => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        problems.push(`${file.name}: only JPG, PNG and WEBP are allowed`);
      } else if (file.size > MAX_SIZE) {
        problems.push(`${file.name}: must be 5 MB or smaller`);
      } else {
        valid.push(file);
      }
    });

    const slots = Math.max(maxFiles - files.length, 0);

    if (valid.length > slots) {
      problems.push(
        `You can add ${slots} more image${slots === 1 ? "" : "s"} (maximum ${maxFiles})`
      );
    }

    const accepted = valid.slice(0, slots).map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
    }));

    if (accepted.length > 0) {
      onChange([...files, ...accepted]);
    }

    if (problems.length > 0) {
      setError(problems.join(" • "));
    }
  };

  const handleInputChange = (e) => {
    addFiles(e.target.files);
    e.target.value = ""; // lets you pick the same file again later
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);

    if (!disabled) {
      addFiles(e.dataTransfer.files);
    }
  };

  const makeMain = (index) => {
    const copy = [...files];
    const [item] = copy.splice(index, 1);
    copy.unshift(item);
    onChange(copy);
  };

  const move = (index, direction) => {
    const target = index + direction;

    if (target < 0 || target >= files.length) {
      return;
    }

    const copy = [...files];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange(copy);
  };

  const remove = (id) => {
    const item = files.find((f) => f.id === id);

    if (item) {
      URL.revokeObjectURL(item.preview);
    }

    onChange(files.filter((f) => f.id !== id));
  };

  return (
    <div>
      <button
        type="button"
        className={`uploader-drop ${dragging ? "dragging" : ""}`}
        disabled={disabled}
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <strong>Click to choose images, or drag them here</strong>
        <span>JPG, PNG or WEBP, up to 5 MB each</span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={handleInputChange}
      />

      {error && <p className="uploader-error">{error}</p>}

      {files.length > 0 && (
        <>
          <div className="img-grid">
            {files.map((item, index) => (
              <div className="img-tile" key={item.id}>
                <img
                  src={item.preview}
                  alt={`Preview ${index + 1}`}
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
                      disabled={disabled}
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
                    disabled={disabled || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ◀
                  </button>

                  <button
                    type="button"
                    className="img-btn"
                    title="Move right"
                    aria-label="Move right"
                    disabled={disabled || index === files.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ▶
                  </button>

                  <button
                    type="button"
                    className="img-btn img-btn-danger"
                    title="Remove"
                    aria-label="Remove image"
                    disabled={disabled}
                    onClick={() => remove(item.id)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="uploader-hint">
            The first image is the main image. Use ★ to make another one main.
          </p>
        </>
      )}
    </div>
  );
}

export default ImageUploader;