import fs from "node:fs";
import readline from "node:readline/promises";
import { uploadImage, deleteImage } from "./utils/cloudinaryHelpers.js";

const run = async () => {
  // Use the image path you type after the command, or this sample
  const filePath = process.argv[2] || "../frontend/public/images/product-1.jpg";

  try {
    const buffer = fs.readFileSync(filePath);

    console.log("Uploading:", filePath);
    const image = await uploadImage(buffer, "shopez/test");

    console.log("Uploaded:");
    console.log(image);
    console.log("Open the url in your browser to see the image.");

    // Wait, so you can look at the image first
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    await rl.question("Press Enter to delete the test image from Cloudinary...");
    rl.close();

    const deleted = await deleteImage(image.publicId);
    console.log("Deleted:", deleted);
  } catch (error) {
    console.error("Test failed:", error?.error?.message || error.message);
  }
};

run();