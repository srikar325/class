import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [40, "Category name cannot be longer than 40 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, "Description cannot be longer than 200 characters"],
      default: "",
    },
    // Optional image. MongoDB stores only the link and the Cloudinary ID.
    image: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Category", categorySchema);