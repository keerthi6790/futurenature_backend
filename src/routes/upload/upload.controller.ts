import { FastifyReply, FastifyRequest } from "fastify";
import {
  ZodUploadImageRequestSchema,
  ZodDeleteImageRequestSchema,
} from "./upload.schema";
import { uploadToS3, deleteFromS3 } from "../../utils/s3.utils";

export const uploadImageController = async (
  request: FastifyRequest<{ Body: ZodUploadImageRequestSchema }>,
  reply: FastifyReply
) => {
  const { file, fileName = "image.jpg", folder = "uploads", contentType } = request.body;

  try {
    if (!file) {
      return reply.code(400).send({
        status: false,
        message: "No image file data provided",
      });
    }

    const s3Url = await uploadToS3(file, fileName, contentType, folder);

    return reply.code(200).send({
      status: true,
      message: "Image uploaded successfully to AWS S3",
      url: s3Url,
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return reply.code(500).send({
      status: false,
      message: error.message || "Failed to upload image to AWS S3",
    });
  }
};

export const deleteImageController = async (
  request: FastifyRequest<{ Body: ZodDeleteImageRequestSchema }>,
  reply: FastifyReply
) => {
  const { fileUrl } = request.body;

  try {
    if (!fileUrl) {
      return reply.code(400).send({
        status: false,
        message: "fileUrl is required",
      });
    }

    const deleted = await deleteFromS3(fileUrl);

    return reply.code(200).send({
      status: deleted,
      message: deleted
        ? "Image removed successfully from AWS S3"
        : "Image could not be removed or is not hosted on our S3 bucket",
    });
  } catch (error: any) {
    console.error("Delete image error:", error);
    return reply.code(500).send({
      status: false,
      message: error.message || "Failed to delete image from AWS S3",
    });
  }
};
