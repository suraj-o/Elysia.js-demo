import { Elysia } from "elysia";
import { CartService } from "../service/cart.service";
import { AddToCartDto, UpdateCartItemDto, CartItemParamsDto } from "../dto/cart.dto";
import { authGuard } from "@/common/middleware/auth.middleware";
import { ok } from "@/common/types/api.types";

const cartService = new CartService();

export const cartController = new Elysia({ prefix: "/cart", tags: ["Cart"] })
  .use(authGuard)

  .get("/", ({ user }) => ok(cartService.getCart(user.userId)), {
    detail: { summary: "Get my cart", security: [{ bearerAuth: [] }], tags: ["Cart"] },
  })

  .post(
    "/items",
    ({ body, user }) => ok(cartService.addItem(user.userId, body.product_id, body.quantity)),
    {
      body: AddToCartDto,
      detail: { summary: "Add item to cart", security: [{ bearerAuth: [] }], tags: ["Cart"] },
    }
  )

  .patch(
    "/items/:productId",
    ({ params, body, user }) =>
      ok(cartService.updateItem(user.userId, params.productId, body.quantity)),
    {
      params: CartItemParamsDto,
      body: UpdateCartItemDto,
      detail: { summary: "Update cart item quantity", security: [{ bearerAuth: [] }], tags: ["Cart"] },
    }
  )

  .delete(
    "/items/:productId",
    ({ params, user }) => ok(cartService.removeItem(user.userId, params.productId)),
    {
      params: CartItemParamsDto,
      detail: { summary: "Remove item from cart", security: [{ bearerAuth: [] }], tags: ["Cart"] },
    }
  )

  .delete("/", ({ user, set }) => {
    cartService.clearCart(user.userId);
    set.status = 204;
  }, {
    detail: { summary: "Clear entire cart", security: [{ bearerAuth: [] }], tags: ["Cart"] },
  });
