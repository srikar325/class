import multer from "multer";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per image
const MAX_FILES = 8; // images per request
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Keep uploaded files in memory. We send them straight to Cloudinary,
// so nothing is saved on our own computer or server.
const storage = multer.memoryStorage();

// Only accept real image types
const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG and WEBP images are allowed"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
});

// Wraps Multer so that any upload problem becomes a clean JSON message
const handleUpload = (uploader) => (req, res, next) => {
  uploader(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError) {
      const messages = {
        LIMIT_FILE_SIZE: "Each image must be 5 MB or smaller",
        LIMIT_FILE_COUNT: `You can upload up to ${MAX_FILES} images at a time`,
        LIMIT_UNEXPECTED_FILE: "Unexpected file field in the upload",
      };

      return res
        .status(400)
        .json({ message: messages[error.code] || error.message });
    }

    return res.status(400).json({ message: error.message });
  });
};

// Several images, sent in a form field named "images" (products)
export const uploadProductImages = handleUpload(
  upload.array("images", MAX_FILES)
);

// One image, sent in a form field named "image" (category, profile, banner)
export const uploadSingleImage = handleUpload(upload.single("image"));