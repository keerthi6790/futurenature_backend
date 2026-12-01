import { FastifyInstance } from "fastify";
import { $ref } from "./blog.schema";
import {
  getAllBlogs,
  getBlogById,
  addBlog,
  updateBlog,
  deleteBlog,
} from "./blog.controller";

export async function BlogRoutes(app: FastifyInstance) {
  // Get all blogs (Public)
  app.get(
    "/",
    {
      schema: {
        querystring: {
          type: "object",
          properties: {
            includeInactive: { type: "string" },
          },
        },
        tags: ["Blog"],
        summary: "List all blogs",
      },
    },
    getAllBlogs
  );

  app.get(
    "/all",
    {
      schema: {
        querystring: {
          type: "object",
          properties: {
            includeInactive: { type: "string" },
          },
        },
        tags: ["Blog"],
        summary: "List all blogs",
      },
    },
    getAllBlogs
  );

  // Get single blog by ID
  app.get(
    "/:id",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        tags: ["Blog"],
        summary: "Get blog by ID",
      },
    },
    getBlogById
  );

  // Add blog (Admin only)
  app.post(
    "/",
    {
      preHandler: [app.authenticate],
      schema: {
        body: $ref("AddBlogRequestSchema"),
        tags: ["Blog"],
        summary: "Add a new blog article (Admin only)",
      },
    },
    addBlog
  );

  app.post(
    "/add",
    {
      preHandler: [app.authenticate],
      schema: {
        body: $ref("AddBlogRequestSchema"),
        tags: ["Blog"],
        summary: "Add a new blog article (Admin only)",
      },
    },
    addBlog
  );

  // Update blog (Admin only)
  app.put(
    "/:id",
    {
      preHandler: [app.authenticate],
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        body: $ref("UpdateBlogRequestSchema"),
        tags: ["Blog"],
        summary: "Update an existing blog article (Admin only)",
      },
    },
    updateBlog
  );

  app.put(
    "/update/:id",
    {
      preHandler: [app.authenticate],
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        body: $ref("UpdateBlogRequestSchema"),
        tags: ["Blog"],
        summary: "Update an existing blog article (Admin only)",
      },
    },
    updateBlog
  );

  // Delete blog (Admin only)
  app.delete(
    "/:id",
    {
      preHandler: [app.authenticate],
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        tags: ["Blog"],
        summary: "Delete a blog article (Admin only)",
      },
    },
    deleteBlog
  );

  app.delete(
    "/delete/:id",
    {
      preHandler: [app.authenticate],
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        tags: ["Blog"],
        summary: "Delete a blog article (Admin only)",
      },
    },
    deleteBlog
  );
}

export default BlogRoutes;
