import express from "express";
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductImages,
  removeProductImage,
  reorderProductImages,
  replaceProductImage,
} from "../controllers/productController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  uploadProductImages,
  uploadSingleImage,
} from "../middleware/uploadMiddleware.js";

const router = express.Router();

// ----- Anyone can look at products -----
router.get("/", getProducts);
router.get("/:id", getProduct);

// ----- Admin only -----
// protect + authorize run BEFORE the upload middleware, so a visitor who is
// not an admin can never upload files to our server.
router.post(
  "/",
  protect,
  authorize("admin"),
  uploadProductImages,
  createProduct
);
router.put("/:id", protect, authorize("admin"), updateProduct);
router.delete("/:id", protect, authorize("admin"), deleteProduct);

// Image management
router.post(
  "/:id/images",
  protect,
  authorize("admin"),
  uploadProductImages,
  addProductImages
);
router.delete("/:id/images", protect, authorize("admin"), removeProductImage);
router.put(
  "/:id/images/order",
  protect,
  authorize("admin"),
  reorderProductImages
);
router.put(
  "/:id/images/replace",
  protect,
  authorize("admin"),
  uploadSingleImage,
  replaceProductImage
);

export default router;