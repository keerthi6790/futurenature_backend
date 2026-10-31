import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import dotenv from "dotenv";

dotenv.config();

const s3Client = new S3Client({
  region: process.env.AWS_REGION || "",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

const bucketName = process.env.AWS_S3_BUCKET_NAME || "";

/**
 * Extracts the S3 object key from an AWS S3 URL or returns the key if already relative
 */
export const extractS3KeyFromUrl = (fileUrlOrKey: string): string | null => {
  if (!fileUrlOrKey || typeof fileUrlOrKey !== "string") return null;
  // If base64 or blob, ignore
  if (fileUrlOrKey.startsWith("data:") || fileUrlOrKey.startsWith("blob:")) return null;

  // If already a relative S3 key (e.g. "products/...", "blogs/...")
  if (!fileUrlOrKey.startsWith("http://") && !fileUrlOrKey.startsWith("https://")) {
    return fileUrlOrKey.replace(/^\/+/, "");
  }

  // Ensure it's an S3 URL
  if (!fileUrlOrKey.includes("amazonaws.com") && !fileUrlOrKey.includes(bucketName)) {
    return null;
  }

  try {
    const parsed = new URL(fileUrlOrKey);
    let key = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
    // Handle path-style URLs where bucket name is first segment
    if (key.startsWith(bucketName + "/")) {
      key = key.slice(bucketName.length + 1);
    }
    return key || null;
  } catch {
    return null;
  }
};

/**
 * Uploads a base64 image or buffer to S3
 * @param fileData Base64 string or Buffer
 * @param fileName Desired filename in S3
 * @param contentType MIME type of the file (auto-detected if base64)
 * @param folder S3 folder prefix (defaults to "uploads")
 * @returns The public URL of the uploaded file
 */
export const uploadToS3 = async (
  fileData: string | Buffer,
  fileName: string = "image.jpg",
  contentType?: string,
  folder: string = "uploads",
): Promise<string> => {
  let body: Buffer;
  let finalContentType = contentType || "image/jpeg";

  if (typeof fileData === "string") {
    // If it's a data URI, auto-detect MIME type: data:image/png;base64,...
    if (fileData.startsWith("data:")) {
      const mimeMatch = fileData.match(/^data:([^;]+);base64,/);
      if (mimeMatch && mimeMatch[1] && !contentType) {
        finalContentType = mimeMatch[1];
      }
    }
    const base64Content = fileData.split(";base64,").pop() || fileData;
    body = Buffer.from(base64Content, "base64");
  } else {
    body = fileData;
  }

  // Clean filename to prevent weird characters
  const safeName = (fileName || "image.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
  const targetFolder = folder || "uploads";
  const key = `${targetFolder}/${Date.now()}-${safeName}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: body,
    ContentType: finalContentType,
  });

  try {
    await s3Client.send(command);
    return `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
  } catch (error) {
    console.error("S3 Upload Error:", error);
    throw new Error("Failed to upload image to S3");
  }
};

/**
 * Deletes an image from AWS S3 given its full URL or S3 key
 * @param fileUrlOrKey The public AWS S3 URL or S3 object key
 * @returns boolean indicating success
 */
export const deleteFromS3 = async (fileUrlOrKey: string): Promise<boolean> => {
  const key = extractS3KeyFromUrl(fileUrlOrKey);
  if (!key) return false;

  const command = new DeleteObjectCommand({
    Bucket: bucketName,
    Key: key,
  });

  try {
    await s3Client.send(command);
    console.log(`Deleted from S3: ${key}`);
    return true;
  } catch (error) {
    console.error("S3 Delete Error for key:", key, error);
    return false;
  }
};
