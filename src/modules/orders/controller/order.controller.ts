import { Elysia } from "elysia";
import { OrderService } from "../service/order.service";
import {
  CreateOrderDto,
  UpdateOrderStatusDto,
  OrderParamsDto,
  OrderQueryDto,
} from "../dto/order.dto";
import { authGuard, adminGuard } from "@/common/middleware/auth.middleware";
import { ok } from "@/common/types/api.types";
import type { OrderStatus } from "../model/order.model";

const orderService = new OrderService();

export const orderController = new Elysia({ prefix: "/orders", tags: ["Orders"] })

  // ── Customer routes (requires auth) ───────────────────────────────────────
  .use(authGuard)

  .post(
    "/",
    async ({ body, user }) =>
      ok(
        await orderService.createOrder(user.userId, body.shipping_address, body.items),
        "Order placed successfully"
      ),
    {
      body: CreateOrderDto,
      detail: {
        summary: "Place a new order",
        security: [{ bearerAuth: [] }],
        tags: ["Orders"],
      },
    }
  )

  .get(
    "/my",
    ({ query, user }) =>
      ok(orderService.listMyOrders(user.userId, query.page, query.limit, query.status)),
    {
      query: OrderQueryDto,
      detail: {
        summary: "Get my orders",
        security: [{ bearerAuth: [] }],
        tags: ["Orders"],
      },
    }
  )

  .get(
    "/:id",
    ({ params, user }) =>
      ok(orderService.getOrder(params.id, user.userId, user.role === "admin")),
    {
      params: OrderParamsDto,
      detail: {
        summary: "Get order by ID",
        security: [{ bearerAuth: [] }],
        tags: ["Orders"],
      },
    }
  )

  .delete(
    "/:id/cancel",
    ({ params, user }) =>
      ok(
        orderService.cancelOrder(params.id, user.userId, user.role === "admin"),
        "Order cancelled"
      ),
    {
      params: OrderParamsDto,
      detail: {
        summary: "Cancel an order",
        security: [{ bearerAuth: [] }],
        tags: ["Orders"],
      },
    }
  )

  // ── Admin-only routes ──────────────────────────────────────────────────────
  .use(adminGuard)

  .get(
    "/",
    ({ query }) =>
      ok(orderService.listAllOrders(query.page, query.limit, query.status)),
    {
      query: OrderQueryDto,
      detail: {
        summary: "List all orders (admin)",
        security: [{ bearerAuth: [] }],
        tags: ["Orders"],
      },
    }
  )

  .patch(
    "/:id/status",
    ({ params, body }) =>
      ok(
        orderService.updateStatus(params.id, body.status as OrderStatus),
        "Order status updated"
      ),
    {
      params: OrderParamsDto,
      body: UpdateOrderStatusDto,
      detail: {
        summary: "Update order status (admin)",
        security: [{ bearerAuth: [] }],
        tags: ["Orders"],
      },
    }
  );
