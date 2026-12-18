import { useState } from "react";
import SafeImage from "./safeImage.jsx";
import { optimizeImage, buildSrcSet } from "../utils/imageUrl.js";
import "./ProductGallery.css";

// Big main image with hover zoom, and clickable thumbnails below it
function ProductGallery({ images = [], name }) {
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState({ active: false, x: 50, y: 50 });

  // If an image was removed, never point past the end of the list
  const index = Math.min(selected, Math.max(images.length - 1, 0));
  const current = images[index];

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();

    setZoom({
      active: true,
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <div className="gallery">
      <div
        className="gallery-main"
        onMouseMove={handleMove}
        onMouseLeave={() => setZoom({ active: false, x: 50, y: 50 })}
      >
        <SafeImage
          // key makes React start fresh when you pick another thumbnail
          key={current?.publicId || "none"}
          src={optimizeImage(current?.url, 900)}
          srcSet={buildSrcSet(current?.url, [500, 900, 1200])}
          sizes="(max-width: 900px) 100vw, 550px"
          alt={name}
          className="gallery-main-image"
          loading="eager"
          style={{
            transform: zoom.active ? "scale(2)" : "scale(1)",
            transformOrigin: `${zoom.x}% ${zoom.y}%`,
          }}
        />

        {images.length > 0 && (
          <span className="gallery-hint">Hover to zoom</span>
        )}
      </div>

      {images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((image, i) => (
            <button
              type="button"
              key={image.publicId}
              className={`gallery-thumb ${i === index ? "active" : ""}`}
              aria-label={`Show image ${i + 1}`}
              onClick={() => setSelected(i)}
            >
              <SafeImage
                src={optimizeImage(image.url, 120)}
                alt={`${name} thumbnail ${i + 1}`}
                className="gallery-thumb-image"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProductGallery;