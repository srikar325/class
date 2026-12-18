import cloudinary from "./config/cloudinary.js";

const run = async () => {
  try {
    const result = await cloudinary.api.ping();
    console.log("Cloudinary connected:", result);
  } catch (error) {
    console.error(
      "Cloudinary error:",
      error?.error?.message || error.message || error
    );
  }
};

run();