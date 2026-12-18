import mongoose from "mongoose";
import Product, { MAX_PRODUCT_IMAGES } from "../models/Product.js";
import {
  uploadImage,
  uploadImages,
  deleteImage,
  deleteImages,
} from "../utils/cloudinaryHelpers.js";
import escapeRegex from "../utils/escapeRegex.js";
const PRODUCT_FOLDER = "shopez/products";

// ---------- Small helpers ----------

// Picks only the product fields we allow, and turns the text "true" into a real true
const productFields = ["name", "description", "price", "oldPrice", "category", "stock"];

const readFields = (body = {}) => {
  const data = {};

  productFields.forEach((field) => {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  });

  if (body.isFeatured !== undefined) {
    data.isFeatured = body.isFeatured === true || body.isFeatured === "true";
  }

  return data;
};

// Finds a product, or sends a 404 and returns null
const findProduct = async (id, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404).json({ message: "Product not found" });
    return null;
  }

  const product = await Product.findById(id);

  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return null;
  }

  return product;
};

// Turns an error into a clean JSON reply
const sendError = (res, error, label) => {
  if (error.name === "ValidationError") {
    const messages = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (error.name === "CastError") {
    return res.status(400).json({ message: `Invalid value for ${error.path}` });
  }

  console.error(`${label} error:`, error.message);
  return res.status(500).json({ message: "Server error. Please try again." });
};

// ---------- Public routes ----------

// GET /api/products?featured=true&page=1&limit=20

// GET /api/products?q=&category=&minPrice=&maxPrice=&inStock=&featured=&sort=&page=&limit=
export const getProducts = async (req, res) => {
  try {
    // Query values must be plain text (guards against ?q=a&q=b)
    const text = (value) => (typeof value === "string" ? value.trim() : "");

    const q = text(req.query.q).slice(0, 60);
    const category = text(req.query.category);
    const filter = {};

    if (req.query.featured === "true") {
      filter.isFeatured = true;
    }

    if (q) {
      const pattern = new RegExp(escapeRegex(q), "i");
      filter.$or = [
        { name: pattern },
        { description: pattern },
        { category: pattern },
      ];
    }

    if (category) {
      filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
    }

    const price = {};
    const minPrice = text(req.query.minPrice);
    const maxPrice = text(req.query.maxPrice);

    if (minPrice !== "" && !Number.isNaN(Number(minPrice))) {
      price.$gte = Number(minPrice);
    }
    if (maxPrice !== "" && !Number.isNaN(Number(maxPrice))) {
      price.$lte = Number(maxPrice);
    }
    if (Object.keys(price).length > 0) {
      filter.price = price;
    }

    if (req.query.inStock === "true") {
      filter.stock = { $gt: 0 };
    }

    const sorts = {
      newest: { createdAt: -1 },
      price_asc: { price: 1, _id: 1 },
      price_desc: { price: -1, _id: 1 },
      name: { name: 1 },
    };
    const sortBy = sorts[text(req.query.sort)] || sorts.newest;

    const pageSize = Math.min(Number(req.query.limit) || 20, 100);
    const page = Math.max(Number(req.query.page) || 1, 1);

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sortBy)
        .skip((page - 1) * pageSize)
        .limit(pageSize),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      products,
      page,
      pages: Math.ceil(total / pageSize),
      total,
    });
  } catch (error) {
    console.error("Get products error:", error.message);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// GET /api/products/:id
export const getProduct = async (req, res) => {
  try {
    const product = await findProduct(req.params.id, res);
    if (!product) return;

    res.status(200).json({ product });
  } catch (error) {
    sendError(res, error, "Get product");
  }
};

// ---------- Admin routes ----------

// POST /api/products  (form data: text fields + "images" files)
export const createProduct = async (req, res) => {
  let uploaded = [];

  try {
    const product = new Product(readFields(req.body));

    // Check the text fields BEFORE uploading anything
    const validationError = product.validateSync();
    if (validationError) {
      const messages = Object.values(validationError.errors).map(
        (e) => e.message
      );
      return res.status(400).json({ message: messages.join(", ") });
    }

    const files = req.files || [];

    if (files.length > 0) {
      uploaded = await uploadImages(files, PRODUCT_FOLDER);
      product.images = uploaded;
    }

    await product.save();

    res.status(201).json({ message: "Product created", product });
  } catch (error) {
    // Saving failed: remove the images we just uploaded
    await deleteImages(uploaded.map((image) => image.publicId));
    sendError(res, error, "Create product");
  }
};

// PUT /api/products/:id  (text details only)
export const updateProduct = async (req, res) => {
  try {
    const product = await findProduct(req.params.id, res);
    if (!product) return;

    product.set(readFields(req.body));
    await product.save();

    res.status(200).json({ message: "Product updated", product });
  } catch (error) {
    sendError(res, error, "Update product");
  }
};

// DELETE /api/products/:id  (also deletes its images from Cloudinary)
export const deleteProduct = async (req, res) => {
  try {
    const product = await findProduct(req.params.id, res);
    if (!product) return;

    const publicIds = product.images.map((image) => image.publicId);

    await product.deleteOne();
    await deleteImages(publicIds);

    res.status(200).json({ message: "Product deleted" });
  } catch (error) {
    sendError(res, error, "Delete product");
  }
};

// POST /api/products/:id/images  (adds more images)
export const addProductImages = async (req, res) => {
  let uploaded = [];

  try {
    const files = req.files || [];

    if (files.length === 0) {
      return res.status(400).json({ message: "Please choose at least one image" });
    }

    const product = await findProduct(req.params.id, res);
    if (!product) return;

    if (product.images.length + files.length > MAX_PRODUCT_IMAGES) {
      return res.status(400).json({
        message: `A product can have up to ${MAX_PRODUCT_IMAGES} images. This one already has ${product.images.length}.`,
      });
    }

    uploaded = await uploadImages(files, PRODUCT_FOLDER);
    product.images.push(...uploaded);
    await product.save();

    res.status(200).json({ message: "Images added", product });
  } catch (error) {
    await deleteImages(uploaded.map((image) => image.publicId));
    sendError(res, error, "Add images");
  }
};

// DELETE /api/products/:id/images  (body: { "publicId": "..." })
export const removeProductImage = async (req, res) => {
  try {
    const { publicId } = req.body || {};

    if (!publicId) {
      return res.status(400).json({ message: "publicId is required" });
    }

    const product = await findProduct(req.params.id, res);
    if (!product) return;

    const exists = product.images.some((image) => image.publicId === publicId);

    if (!exists) {
      return res.status(404).json({ message: "Image not found on this product" });
    }

    product.images = product.images.filter(
      (image) => image.publicId !== publicId
    );
    await product.save();

    // Remove the file from Cloudinary after the database is updated
    await deleteImage(publicId);

    res.status(200).json({ message: "Image removed", product });
  } catch (error) {
    sendError(res, error, "Remove image");
  }
};

// PUT /api/products/:id/images/order  (body: { "order": ["id1", "id2", ...] })
// The first image in the list becomes the main image.
export const reorderProductImages = async (req, res) => {
  try {
    const { order } = req.body || {};

    if (!Array.isArray(order)) {
      return res
        .status(400)
        .json({ message: "order must be a list of image public IDs" });
    }

    const product = await findProduct(req.params.id, res);
    if (!product) return;

    const current = product.images.map((image) => image.publicId);

    const isSameSet =
      order.length === current.length &&
      new Set(order).size === order.length &&
      order.every((id) => current.includes(id));

    if (!isSameSet) {
      return res.status(400).json({
        message: "The order must contain every image of this product exactly once",
      });
    }

    product.images = order.map((id) =>
      product.images.find((image) => image.publicId === id)
    );
    await product.save();

    res.status(200).json({ message: "Images reordered", product });
  } catch (error) {
    sendError(res, error, "Reorder images");
  }
};

// PUT /api/products/:id/images/replace
// (form data: "publicId" of the old image + "image" file)
export const replaceProductImage = async (req, res) => {
  let uploaded = null;

  try {
    const { publicId } = req.body || {};

    if (!req.file) {
      return res.status(400).json({ message: "Please choose an image" });
    }

    if (!publicId) {
      return res.status(400).json({ message: "publicId is required" });
    }

    const product = await findProduct(req.params.id, res);
    if (!product) return;

    const index = product.images.findIndex(
      (image) => image.publicId === publicId
    );

    if (index === -1) {
      return res.status(404).json({ message: "Image not found on this product" });
    }

    // New image goes into the same position as the old one
    uploaded = await uploadImage(req.file.buffer, PRODUCT_FOLDER);
    product.images.set(index, uploaded);
    await product.save();

    // Only now remove the old file from Cloudinary
    await deleteImage(publicId);

    res.status(200).json({ message: "Image replaced", product });
  } catch (error) {
    if (uploaded) {
      await deleteImage(uploaded.publicId);
    }
    sendError(res, error, "Replace image");
  }
};