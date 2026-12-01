"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteFromS3 = exports.uploadToS3 = exports.extractS3KeyFromUrl = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const s3Client = new client_s3_1.S3Client({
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
const extractS3KeyFromUrl = (fileUrlOrKey) => {
    if (!fileUrlOrKey || typeof fileUrlOrKey !== "string")
        return null;
    // If base64 or blob, ignore
    if (fileUrlOrKey.startsWith("data:") || fileUrlOrKey.startsWith("blob:"))
        return null;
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
    }
    catch (_a) {
        return null;
    }
};
exports.extractS3KeyFromUrl = extractS3KeyFromUrl;
/**
 * Uploads a base64 image or buffer to S3
 * @param fileData Base64 string or Buffer
 * @param fileName Desired filename in S3
 * @param contentType MIME type of the file (auto-detected if base64)
 * @param folder S3 folder prefix (defaults to "uploads")
 * @returns The public URL of the uploaded file
 */
const uploadToS3 = (fileData_1, ...args_1) => __awaiter(void 0, [fileData_1, ...args_1], void 0, function* (fileData, fileName = "image.jpg", contentType, folder = "uploads") {
    let body;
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
    }
    else {
        body = fileData;
    }
    // Clean filename to prevent weird characters
    const safeName = (fileName || "image.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
    const targetFolder = folder || "uploads";
    const key = `${targetFolder}/${Date.now()}-${safeName}`;
    const command = new client_s3_1.PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: body,
        ContentType: finalContentType,
    });
    try {
        yield s3Client.send(command);
        return `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
    }
    catch (error) {
        console.error("S3 Upload Error:", error);
        throw new Error("Failed to upload image to S3");
    }
});
exports.uploadToS3 = uploadToS3;
/**
 * Deletes an image from AWS S3 given its full URL or S3 key
 * @param fileUrlOrKey The public AWS S3 URL or S3 object key
 * @returns boolean indicating success
 */
const deleteFromS3 = (fileUrlOrKey) => __awaiter(void 0, void 0, void 0, function* () {
    const key = (0, exports.extractS3KeyFromUrl)(fileUrlOrKey);
    if (!key)
        return false;
    const command = new client_s3_1.DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
    });
    try {
        yield s3Client.send(command);
        console.log(`Deleted from S3: ${key}`);
        return true;
    }
    catch (error) {
        console.error("S3 Delete Error for key:", key, error);
        return false;
    }
});
exports.deleteFromS3 = deleteFromS3;
