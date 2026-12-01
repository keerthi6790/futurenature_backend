import { FastifyReply, FastifyRequest } from "fastify";
import {
  ZodAddBlogRequestSchema,
  ZodUpdateBlogRequestSchema,
} from "./blog.schema";
import prisma from "../../utils/Prisma";
import { uploadToS3, deleteFromS3 } from "../../utils/s3.utils";

export const getAllBlogs = async (
  request: FastifyRequest<{ Querystring: { includeInactive?: string } }>,
  reply: FastifyReply
) => {
  const { includeInactive } = request.query;

  try {
    const blogs = await (prisma as any).blog.findMany({
      where: {
        isDeleted: false,
        ...(includeInactive === "true" ? {} : { isActive: true }),
      },
      orderBy: [
        { order: "asc" },
        { createdAt: "desc" },
      ],
    });

    reply.code(200).send({
      status: true,
      data: blogs,
    });
  } catch (err: any) {
    console.error("getAllBlogs error:", err);
    reply.code(500).send({
      status: false,
      message: err.message || "Failed to fetch blogs",
    });
  }
};

export const getBlogById = async (
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) => {
  const { id } = request.params;

  try {
    const blog = await (prisma as any).blog.findFirst({
      where: { id, isDeleted: false },
    });

    if (!blog) {
      return reply.code(404).send({
        status: false,
        message: "Blog not found",
      });
    }

    reply.code(200).send({
      status: true,
      data: blog,
    });
  } catch (err: any) {
    console.error("getBlogById error:", err);
    reply.code(500).send({
      status: false,
      message: err.message || "Failed to fetch blog",
    });
  }
};

export const addBlog = async (
  request: FastifyRequest<{ Body: ZodAddBlogRequestSchema }>,
  reply: FastifyReply
) => {
  const {
    title,
    subtitle,
    description,
    imageUrl,
    redirectionLink,
    order = 0,
    isActive = true,
  } = request.body;

  try {
    if (!(request.user as any)?.isAdmin) {
      return reply.code(403).send({
        status: false,
        message: "You don't have access to add blog articles (Admin only)",
      });
    }

    if (!imageUrl) {
      return reply.code(400).send({
        status: false,
        message: "Blog image is required",
      });
    }

    let processedImageUrl = imageUrl;
    if (imageUrl.startsWith("data:image/") || imageUrl.length > 500) {
      processedImageUrl = await uploadToS3(
        imageUrl,
        `blog-${Date.now()}.jpg`
      );
    }

    const blog = await (prisma as any).blog.create({
      data: {
        title,
        subtitle,
        description,
        imageUrl: processedImageUrl,
        redirectionLink: redirectionLink || null,
        order: Number(order) || 0,
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    reply.code(200).send({
      status: true,
      message: "Blog created successfully!",
      data: blog,
    });
  } catch (err: any) {
    console.error("addBlog error:", err);
    reply.code(500).send({
      status: false,
      message: err.message || "Failed to add blog",
    });
  }
};

export const updateBlog = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: ZodUpdateBlogRequestSchema;
  }>,
  reply: FastifyReply
) => {
  const { id } = request.params;
  const {
    title,
    subtitle,
    description,
    imageUrl,
    redirectionLink,
    order,
    isActive,
  } = request.body;

  try {
    if (!(request.user as any)?.isAdmin) {
      return reply.code(403).send({
        status: false,
        message: "You don't have access to update blog articles (Admin only)",
      });
    }

    const existingBlog = await (prisma as any).blog.findUnique({
      where: { id },
    });

    if (!existingBlog) {
      return reply.code(404).send({
        status: false,
        message: "Blog not found",
      });
    }

    let processedImageUrl = existingBlog.imageUrl;
    if (imageUrl) {
      if (imageUrl.startsWith("data:image/") || imageUrl.length > 500) {
        processedImageUrl = await uploadToS3(
          imageUrl,
          `blog-${Date.now()}.jpg`,
          undefined,
          "blogs"
        );
      } else {
        processedImageUrl = imageUrl;
      }

      // If updating with a new image, clean up old image from S3
      if (
        existingBlog.imageUrl &&
        existingBlog.imageUrl !== processedImageUrl &&
        !existingBlog.imageUrl.startsWith("data:")
      ) {
        await deleteFromS3(existingBlog.imageUrl);
      }
    }

    const updatedBlog = await (prisma as any).blog.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(subtitle !== undefined && { subtitle }),
        ...(description !== undefined && { description }),
        ...(imageUrl !== undefined && { imageUrl: processedImageUrl }),
        ...(redirectionLink !== undefined && {
          redirectionLink: redirectionLink || null,
        }),
        ...(order !== undefined && { order: Number(order) }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    reply.code(200).send({
      status: true,
      message: "Blog updated successfully!",
      data: updatedBlog,
    });
  } catch (err: any) {
    console.error("updateBlog error:", err);
    reply.code(500).send({
      status: false,
      message: err.message || "Failed to update blog",
    });
  }
};

export const deleteBlog = async (
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) => {
  const { id } = request.params;

  try {
    if (!(request.user as any)?.isAdmin) {
      return reply.code(403).send({
        status: false,
        message: "You don't have access to delete blog articles (Admin only)",
      });
    }

    const existingBlog = await (prisma as any).blog.findUnique({
      where: { id },
    });

    if (existingBlog && existingBlog.imageUrl) {
      await deleteFromS3(existingBlog.imageUrl);
    }

    await (prisma as any).blog.delete({
      where: { id },
    });

    reply.code(200).send({
      status: true,
      message: "Blog deleted successfully!",
    });
  } catch (err: any) {
    console.error("deleteBlog error:", err);
    reply.code(500).send({
      status: false,
      message: err.message || "Failed to delete blog",
    });
  }
};
