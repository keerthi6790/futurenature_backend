import { buildJsonSchemas } from "fastify-zod";
import z from "zod";

const UploadImageRequestSchema = z.object({
  file: z.string({
    required_error: "Image file data is required (base64 string or data URL)",
  }),
  fileName: z.string().optional().default("image.jpg"),
  folder: z.string().optional().default("uploads"),
  contentType: z.string().optional(),
});

const UploadImageResponseSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  url: z.string(),
});

const DeleteImageRequestSchema = z.object({
  fileUrl: z.string({
    required_error: "fileUrl or key is required",
  }),
});

export type ZodUploadImageRequestSchema = z.infer<typeof UploadImageRequestSchema>;
export type ZodUploadImageResponseSchema = z.infer<typeof UploadImageResponseSchema>;
export type ZodDeleteImageRequestSchema = z.infer<typeof DeleteImageRequestSchema>;

export const { schemas: uploadSchemas, $ref } = buildJsonSchemas(
  {
    UploadImageRequestSchema,
    UploadImageResponseSchema,
    DeleteImageRequestSchema,
  },
  { $id: "uploadSchemas" }
);
