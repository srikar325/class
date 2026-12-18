import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { uploadImage, deleteImage } from "../utils/cloudinaryHelpers.js";
import escapeRegex from "../utils/escapeRegex.js";

const FOLDER = "shopez/categories";

const findCategory = async (id, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404).json({ message: "Category not found" });
    return null;
  }

  const category = await Category.findById(id);

  if (!category) {
    res.status(404).json({ message: "Category not found" });
    return null;
  }

  return category;
};

// Is this name used by ANOTHER category? (ignores capital letters)
const nameTaken = async (name, ignoreId) => {
  const found = await Category.findOne({
    name: new RegExp(`^${escapeRegex(name)}$`, "i"),
  });
  return Boolean(found) && String(found._id) !== String(ignoreId);
};

const sendError = (res, error, label) => {
  if (error.name === "ValidationError") {
    const messages = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  console.error(`${label} error:`, error.message);
  return res.status(500).json({ message: "Server error. Please try again." });
};

// GET /api/categories  (public)
export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.status(200).json({ categories });
  } catch (error) {
    sendError(res, error, "Get categories");
  }
};

// POST /api/categories  (admin, form data: name, description, image)
export const createCategory = async (req, res) => {
  let uploaded = null;

  try {
    const body = req.body || {};
    const name = (body.name || "").trim();

    if (name.length < 2) {
      return res
        .status(400)
        .json({ message: "Category name must be at least 2 characters" });
    }

    if (await nameTaken(name)) {
      return res
        .status(409)
        .json({ message: "A category with this name already exists" });
    }

    if (req.file) {
      uploaded = await uploadImage(req.file.buffer, FOLDER);
    }

    const category = await Category.create({
      name,
      description: body.description || "",
      image: uploaded || { url: "", publicId: "" },
    });

    res.status(201).json({ message: "Category created", category });
  } catch (error) {
    if (uploaded) await deleteImage(uploaded.publicId);
    sendError(res, error, "Create category");
  }
};

// PUT /api/categories/:id  (admin, form data; an "image" file replaces the old one)
export const updateCategory = async (req, res) => {
  let uploaded = null;

  try {
    const category = await findCategory(req.params.id, res);
    if (!category) return;

    const body = req.body || {};
    const oldName = category.name;
    const oldPublicId = category.image?.publicId;

    if (body.name !== undefined) {
      const name = body.name.trim();

      if (name.length < 2) {
        return res
          .status(400)
          .json({ message: "Category name must be at least 2 characters" });
      }

      if (await nameTaken(name, category._id)) {
        return res
          .status(409)
          .json({ message: "A category with this name already exists" });
      }

      category.name = name;
    }

    if (body.description !== undefined) {
      category.description = body.description;
    }

    if (req.file) {
      uploaded = await uploadImage(req.file.buffer, FOLDER);
      category.image = uploaded;
    }

    await category.save();

    // Keep products in sync with a renamed category
    if (category.name !== oldName) {
      await Product.updateMany(
        { category: oldName },
        { category: category.name }
      );
    }

    // Only now delete the old image from Cloudinary
    if (uploaded && oldPublicId) {
      await deleteImage(oldPublicId);
    }

    res.status(200).json({ message: "Category updated", category });
  } catch (error) {
    if (uploaded) await deleteImage(uploaded.publicId);
    sendError(res, error, "Update category");
  }
};

// DELETE /api/categories/:id/image  (admin)
export const removeCategoryImage = async (req, res) => {
  try {
    const category = await findCategory(req.params.id, res);
    if (!category) return;

    const oldPublicId = category.image?.publicId;

    category.image = { url: "", publicId: "" };
    await category.save();
    await deleteImage(oldPublicId);

    res.status(200).json({ message: "Image removed", category });
  } catch (error) {
    sendError(res, error, "Remove category image");
  }
};

// DELETE /api/categories/:id  (admin; also deletes its image)
export const deleteCategory = async (req, res) => {
  try {
    const category = await findCategory(req.params.id, res);
    if (!category) return;

    const { name } = category;
    const publicId = category.image?.publicId;

    await category.deleteOne();
    await Product.updateMany({ category: name }, { category: "" });
    await deleteImage(publicId);

    res.status(200).json({ message: "Category deleted" });
  } catch (error) {
    sendError(res, error, "Delete category");
  }
};