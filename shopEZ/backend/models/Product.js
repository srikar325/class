import mongoose from "mongoose";

export const MAX_PRODUCT_IMAGES = 8;

// One image: the Cloudinary link and its unique name on Cloudinary
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
      maxlength: [120, "Product name cannot be longer than 120 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Description cannot be longer than 2000 characters"],
      default: "",
    },

    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },

    // Optional original price, shown crossed out next to the real price
    oldPrice: {
      type: Number,
      min: [0, "Old price cannot be negative"],
      default: null,
      validate: {
        validator: function (value) {
          return value === null || value === undefined || value > this.price;
        },
        message: "Old price must be higher than the price",
      },
    },

    // A plain name for now. Phase 15 turns this into real categories.
    category: {
      type: String,
      trim: true,
      default: "",
    },

    stock: {
      type: Number,
      min: [0, "Stock cannot be negative"],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "Stock must be a whole number",
      },
    },

    // Featured products can be shown on the home page
    isFeatured: {
      type: Boolean,
      default: false,
    },

    // The FIRST image is the main image
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (list) => list.length <= MAX_PRODUCT_IMAGES,
        message: `A product can have up to ${MAX_PRODUCT_IMAGES} images`,
      },
    },
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);

export default Product;