import { FastifyInstance } from "fastify";
import { $ref } from "./upload.schema";
import { uploadImageController, deleteImageController } from "./upload.controller";

export async function UploadRoutes(app: FastifyInstance) {
  // Upload image to AWS S3
  app.post(
    "/",
    {
      preHandler: [app.authenticate],
      schema: {
        body: $ref("UploadImageRequestSchema"),
        tags: ["Upload"],
        summary: "Upload image to AWS S3",
      },
    },
    uploadImageController
  );

  app.post(
    "/image",
    {
      preHandler: [app.authenticate],
      schema: {
        body: $ref("UploadImageRequestSchema"),
        tags: ["Upload"],
        summary: "Upload image to AWS S3",
      },
    },
    uploadImageController
  );

  // Delete image from AWS S3
  app.delete(
    "/",
    {
      preHandler: [app.authenticate],
      schema: {
        body: $ref("DeleteImageRequestSchema"),
        tags: ["Upload"],
        summary: "Delete image from AWS S3",
      },
    },
    deleteImageController
  );

  app.post(
    "/delete",
    {
      preHandler: [app.authenticate],
      schema: {
        body: $ref("DeleteImageRequestSchema"),
        tags: ["Upload"],
        summary: "Delete image from AWS S3 via POST",
      },
    },
    deleteImageController
  );
}

export default UploadRoutes;
