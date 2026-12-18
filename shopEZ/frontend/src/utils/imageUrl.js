// Asks Cloudinary for a smaller, optimized copy of an image.
// f_auto = best format for the browser (WebP/AVIF), q_auto = smart quality,
// w_300 = at most 300 pixels wide. The original stays untouched.
export const optimizeImage = (url, width = 400) => {
  if (!url || !url.includes("/upload/")) {
    return url;
  }

  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width},c_limit/`);
};

// Builds a "srcSet": the same image in several widths. The browser picks
// the smallest one that looks sharp on the visitor's screen.
export const buildSrcSet = (url, widths = [200, 400, 600]) => {
  if (!url || !url.includes("/upload/")) {
    return undefined;
  }

  return widths
    .map((width) => `${optimizeImage(url, width)} ${width}w`)
    .join(", ");
};