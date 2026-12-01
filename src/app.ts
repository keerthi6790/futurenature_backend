require("dotenv").config();
import fastify, { FastifyReply, FastifyRequest } from "fastify";
import fjwt, { FastifyJWT } from "fastify-jwt";
import { UserRoutes } from "./routes/user/user.routes";
import { userSchemas } from "./routes/user/user.schema";
import { productSchemas } from "./routes/product/product.schema";
import { ProductRoutes } from "./routes/product/product.routes";
import { ReviewRoutes } from "./routes/review/review.route";
import { reviewSchema } from "./routes/review/review.schema";
import { AddressRoutes } from "./routes/address/address.route";
import { addressSchema } from "./routes/address/address.schema";
import { CartRoutes } from "./routes/cart/cart.route";
import { cartSchema } from "./routes/cart/cart.schema";
import wishlistRoutes from "./routes/wishlist/wishlist.route";
import contactRoutes from "./routes/contact/contact.route";
import { contactSchemas } from "./routes/contact/contact.schema";
import { PaymentRoutes } from "./routes/payment/payment.route";
import { OrderRoutes } from "./routes/order/order.route";
import { bannerSchemas } from "./routes/banner/banner.schema";
import { BannerRoutes } from "./routes/banner/banner.route";
import { categorySchemas } from "./routes/category/category.schema";
import { CategoryRoutes } from "./routes/category/category.route";
import { blogSchemas } from "./routes/blog/blog.schema";
import { BlogRoutes } from "./routes/blog/blog.route";
import { uploadSchemas } from "./routes/upload/upload.schema";
import { UploadRoutes } from "./routes/upload/upload.route";
import fastifyCors from "@fastify/cors";
import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";

import { sendSimpleMessage } from "./utils/emailService";
import { ConstantsRoutes } from "./routes/constants/constants.route";
import { appendOrderToSheet } from "./utils/googleSheets";

const server = fastify({
  bodyLimit: 15 * 1024 * 1024, // 5MB
});

require("dotenv").config();

if (process.env.JWT_SECRET_KEY)
  server.register(fjwt, { secret: process.env.JWT_SECRET_KEY });

server.register(fastifySwagger, {
  openapi: {
    info: {
      title: "FutureNature API",
      description: "API documentation for FutureNature backend",
      version: "1.0.0",
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
});

server.register(fastifySwaggerUi, {
  routePrefix: "/documentation",
});

server.addHook("preHandler", (req, _, next) => {
  // here we are
  req.jwt = server.jwt;
  return next();
});

server.decorate(
  "authenticate",
  async (req: FastifyRequest, reply: FastifyReply) => {
    const token = req?.headers["authorization"]?.split(" ")[1];
    console.log({ token });
    if (!token) {
      return reply.status(401).send({ message: "Login First" });
    }
    try {
      const decoded = req.jwt.verify<FastifyJWT["user"]>(token);
      req.user = decoded;
    } catch (err) {
      return reply
        .status(401)
        .send({ message: "Session expired or invalid, please login again" });
    }
  },
);

server.register(fastifyCors, {
  origin: [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "https://futurenature12.netlify.app",
    "https://futurenature.in",
    "https://test-futurenature.netlify.app"
  ],
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true,
});

server.get("/", async (request, reply) => {
  reply.code(200).send("Running Up..");
});

server.get("/mail", async (request, reply) => {
  await sendSimpleMessage();
  reply.code(200).send("Mail sent");
});

server.post("/appendToSheet", async (request, reply) => {
  try {
    const result = await appendOrderToSheet({
      address: "asdas",
      customerEmail: "nadkaldsd@gmai.com",
      customerName: "Djkasd",
      items: "asdsd",
      orderId: "asdasd",
      timestamp: "",
      totalAmount: "2323",
      transactionId: "asdsd",
    });
    reply.code(200).send(result);
  } catch (err) {
    reply.code(500).send(err);
  }
});

for (let schema of [
  ...userSchemas,
  ...productSchemas,
  ...reviewSchema,
  ...addressSchema,
  ...cartSchema,
  ...contactSchemas,
  ...bannerSchemas,
  ...categorySchemas,
  ...blogSchemas,
  ...uploadSchemas,
]) {
  server.addSchema(schema);
}

server.register(UserRoutes, { prefix: "api/user" });
server.register(ProductRoutes, { prefix: "api/product" });
server.register(ReviewRoutes, { prefix: "api/review" });
server.register(AddressRoutes, { prefix: "api/address" });
server.register(CartRoutes, { prefix: "api/cart" });
server.register(wishlistRoutes, { prefix: "api/wishlist" });
server.register(contactRoutes, { prefix: "api/contact" });
server.register(ConstantsRoutes, { prefix: "api/constants" });
server.register(PaymentRoutes, { prefix: "api/payment" });
server.register(OrderRoutes, { prefix: "api/order" });
server.register(BannerRoutes, { prefix: "api/banner" });
server.register(CategoryRoutes, { prefix: "api/category" });
server.register(BlogRoutes, { prefix: "api/blog" });
server.register(UploadRoutes, { prefix: "api/upload" });

server
  .listen({ port: 8081, host: "0.0.0.0" })
  .then(() => console.log(`Process running on http://localhost:8081`))
  .catch((err) => {
    console.log({ err });
  });
