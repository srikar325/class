import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

// Load .env here too, because this file can run before server.js does
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true, // always give https links
});

export default cloudinary;