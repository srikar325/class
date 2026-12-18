import mongoose from "mongoose";
import User from "../models/user.js";
import Product from "../models/Product.js";

const loadWishlist = async (userId) => {
  const user = await User.findById(userId).populate("wishlist");
  return (user?.wishlist || []).filter(Boolean); // skip deleted products
};

const fail = (res, error, label) => {
  console.error(`${label} error:`, error.message);
  res.status(500).json({ message: "Server error. Please try again." });
};

// GET /api/wishlist
export const getWishlist = async (req, res) => {
  try {
    res.status(200).json({ products: await loadWishlist(req.user._id) });
  } catch (error) {
    fail(res, error, "Get wishlist");
  }
};

// POST /api/wishlist/:productId
export const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !(await Product.exists({ _id: productId }))
    ) {
      return res.status(404).json({ message: "Product not found" });
    }

    // $addToSet never adds the same product twice
    await User.updateOne(
      { _id: req.user._id },
      { $addToSet: { wishlist: productId } }
    );

    res.status(200).json({ products: await loadWishlist(req.user._id) });
  } catch (error) {
    fail(res, error, "Add to wishlist");
  }
};

// DELETE /api/wishlist/:productId
export const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(404).json({ message: "Product not found" });
    }

    await User.updateOne(
      { _id: req.user._id },
      { $pull: { wishlist: productId } }
    );

    res.status(200).json({ products: await loadWishlist(req.user._id) });
  } catch (error) {
    fail(res, error, "Remove from wishlist");
  }
};