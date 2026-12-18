import { useState } from "react";
import "./safeImage.css";

// Shows an image. If it is missing or fails to load, shows a placeholder.
function SafeImage({
  src,
  alt,
  className = "",
  loading = "lazy",
  icon = "🛍️",
  srcSet,
  sizes,
  style,
}) {
  // Remember WHICH link failed, so a new link gets a fresh chance
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div
        className={`safe-image-fallback ${className}`}
        style={style}
        role="img"
        aria-label={alt}
      >
        {icon}
      </div>
    );
  }

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}

export default SafeImage;