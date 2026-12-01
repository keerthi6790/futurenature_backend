import { FastifyReply, FastifyRequest } from "fastify";
import prisma from "../../utils/Prisma";

export const getOrderById = async (
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
) => {
  try {
    const { id } = request.params;
    const userId = (request.user as any).id;

    const order = await prisma.order.findUnique({
      where: { id, userId },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
        address: true,
      },
    });

    if (!order) {
      return reply.code(404).send({
        status: false,
        message: "Order not found",
      });
    }

    reply.code(200).send({
      status: true,
      data: {
        ...order,
        shippingPrice: order.shippingPrice,
      },
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    reply.code(500).send({
      status: false,
      message: "Something went wrong fetching order",
    });
  }
};

export const getAllOrders = async (
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
) => {
  try {
    if (!(request.user as any).isAdmin) {
      return reply.code(403).send({
        status: false,
        data: "You don't have an access to add the product",
      });
    }

    const order = await prisma.order.findMany({
      where: {
        paymentStatus: "PAID",
      },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
        address: true,
      },
    });

    if (!order) {
      return reply.code(404).send({
        status: false,
        message: "Order not found",
      });
    }

    reply.code(200).send({
      status: true,
      data: order,
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    reply.code(500).send({
      status: false,
      message: "Something went wrong fetching order",
    });
  }
};

export const getMyOrders = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  try {
    const userId = (request.user as any).id;

    const orders = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
        address: true,
      },
    });
    // Add shippingPrice to each order in response
    const ordersWithShipping = orders.map((order) => ({
      ...order,
      shippingPrice: order.shippingPrice,
    }));
    reply.code(200).send({
      status: true,
      data: ordersWithShipping,
    });
    return;

    reply.code(200).send({
      status: true,
      data: orders,
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    reply.code(500).send({
      status: false,
      message: "Something went wrong fetching orders",
    });
  }
};

export const updateOrderStatus = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: { order_status: string };
  }>,
  reply: FastifyReply,
) => {
  try {
    if (!(request.user as any)?.isAdmin) {
      return reply.code(403).send({
        status: false,
        message: "You don't have access to update order status",
      });
    }

    const { id } = request.params;
    const { order_status } = request.body || {};

    const normalizedStatus = (order_status || "").trim().toLowerCase();
    if (!["pending", "shipped"].includes(normalizedStatus)) {
      return reply.code(400).send({
        status: false,
        message: "Invalid order status. Allowed options: pending, shipped",
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        order_status: normalizedStatus,
      },
    });

    return reply.code(200).send({
      status: true,
      message: "Order status updated successfully",
      data: updatedOrder,
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    return reply.code(500).send({
      status: false,
      message: "Something went wrong updating order status",
    });
  }
};

