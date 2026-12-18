import cloudinary from "../config/cloudinary.js";

// Uploads ONE image (a Buffer from Multer) and returns { url, publicId }
export const uploadImage = (fileBuffer, folder = "shopez/products") => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        // Never store an image bigger than 2000 x 2000 pixels
        transformation: [{ width: 2000, height: 2000, crop: "limit" }],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(fileBuffer);
  });
};

// Uploads SEVERAL files (req.files). If one fails, the ones that already
// went up are deleted again, so no orphan images stay on Cloudinary.
export const uploadImages = async (files, folder = "shopez/products") => {
  const results = await Promise.allSettled(
    files.map((file) => uploadImage(file.buffer, folder))
  );

  const uploaded = results
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value);

  const failed = results.find((r) => r.status === "rejected");

  if (failed) {
    await deleteImages(uploaded.map((image) => image.publicId));
    throw new Error(failed.reason?.message || "Image upload failed");
  }

  return uploaded;
};

// Deletes ONE image by its public ID. Never throws, so a Cloudinary
// problem cannot block deleting a product. Returns true or false.
export const deleteImage = async (publicId) => {
  if (!publicId) {
    return false;
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result.result === "ok";
  } catch (error) {
    console.error(`Could not delete image ${publicId}:`, error.message);
    return false;
  }
};

// Deletes several images by their public IDs
export const deleteImages = async (publicIds = []) => {
  await Promise.all(publicIds.map((publicId) => deleteImage(publicId)));
};