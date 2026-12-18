import express from "express";
import {
  getCategories,
  createCategory,
  updateCategory,
  removeCategoryImage,
  deleteCategory,
} from "../controllers/categoryController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { uploadSingleImage } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/", getCategories);

router.post("/", protect, authorize("admin"), uploadSingleImage, createCategory);
router.put("/:id", protect, authorize("admin"), uploadSingleImage, updateCategory);
router.delete("/:id/image", protect, authorize("admin"), removeCategoryImage);
router.delete("/:id", protect, authorize("admin"), deleteCategory);

export default router;