import mongoose from "mongoose";

// A schema describes the shape of one user document
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot be longer than 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // never return the password in normal queries
    },

    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
    },

    // Used later for the profile picture (Cloudinary stores the file,
  
    profileImage: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },

    // Products the user has saved
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  },
  {
    timestamps: true,
  }
);
const User = mongoose.model("User", userSchema);

export default User;