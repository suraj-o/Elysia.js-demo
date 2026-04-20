import { t } from "elysia";

export const CreateOrderDto = t.Object({
  shipping_address: t.String({ minLength: 10, description: "Full shipping address" }),
  items: t.Array(
    t.Object({
      product_id: t.String({ description: "Product ID" }),
      quantity: t.Number({ minimum: 1, description: "Quantity" }),
    }),
    { minItems: 1, description: "Order line items" }
  ),
});

export const UpdateOrderStatusDto = t.Object({
  status: t.Union([
    t.Literal("confirmed"),
    t.Literal("shipped"),
    t.Literal("delivered"),
    t.Literal("cancelled"),
  ], { description: "New order status" }),
});

export const OrderParamsDto = t.Object({
  id: t.String({ description: "Order ID" }),
});

export const OrderQueryDto = t.Object({
  page: t.Optional(t.Numeric({ minimum: 1, default: 1 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, default: 20 })),
  status: t.Optional(t.String({ description: "Filter by status" })),
});
