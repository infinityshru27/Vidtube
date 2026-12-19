import { v2 as cloudinary } from "cloudinary";
import fs from "node:fs/promises";
import "dotenv/config";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadLargeVideo = (localFilePath, options) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader.upload_large(localFilePath, options, (error, result) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(result);
    });
  });

const uploadOnCloudinary = async (localFilePath, resourceType = "auto") => {
  if (!localFilePath) return null;
  try {
    const options = {
      resource_type: resourceType,
    };
    if (resourceType === "video") {
      return await uploadLargeVideo(localFilePath, options);
    }
    return await cloudinary.uploader.upload(localFilePath, options);
  } finally {
    await fs.rm(localFilePath, { force: true });
  }
};

const deleteFromCloudinary = async (publicId, resourceType = "image") => {
  if (!publicId) return null;
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
  });
};

export { uploadOnCloudinary, deleteFromCloudinary };
