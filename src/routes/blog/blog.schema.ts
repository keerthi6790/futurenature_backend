import { buildJsonSchemas } from "fastify-zod";
import z from "zod";

const AddBlogRequestSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().min(1, "Subtitle is required"),
  description: z.string().min(1, "Description is required"),
  imageUrl: z.string().min(1, "Image is required"),
  redirectionLink: z.string().optional().nullable(),
  order: z.number().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const UpdateBlogRequestSchema = AddBlogRequestSchema.partial();

export type ZodAddBlogRequestSchema = z.infer<typeof AddBlogRequestSchema>;
export type ZodUpdateBlogRequestSchema = z.infer<typeof UpdateBlogRequestSchema>;

export const { schemas: blogSchemas, $ref } = buildJsonSchemas(
  {
    AddBlogRequestSchema,
    UpdateBlogRequestSchema,
  },
  { $id: "blogSchemas" }
);
