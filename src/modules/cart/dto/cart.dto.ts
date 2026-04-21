import { t } from "elysia";

export const AddToCartDto = t.Object({
  product_id: t.String({ description: "Product ID to add" }),
  quantity: t.Number({ minimum: 1, default: 1, description: "Quantity to add" }),
});

export const UpdateCartItemDto = t.Object({
  quantity: t.Number({ minimum: 0, description: "New quantity (0 = remove item)" }),
});

export const CartItemParamsDto = t.Object({
  productId: t.String({ description: "Product ID" }),
});
