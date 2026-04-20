import { describe, it, expect, beforeEach, mock } from "bun:test";
import { CartService } from "@/modules/cart/service/cart.service";
import { AppError } from "@/common/utils/errors";

const mockProduct = {
  id: "prod-1",
  name: "Widget",
  price: 10.00,
  stock: 5,
  is_active: 1,
  image_url: null,
};

const mockProductRepo = {
  findById: mock((id: string) => (id === "prod-1" ? mockProduct : null)),
};

describe("CartService", () => {
  let cartService: CartService;

  beforeEach(() => {
    cartService = new CartService();
    (cartService as any).productRepo = mockProductRepo;
    mockProductRepo.findById.mockClear();
  });

  it("getCart() returns empty cart for new user", () => {
    const cart = cartService.getCart("user-1");
    expect(cart.items).toHaveLength(0);
    expect(cart.total).toBe(0);
    expect(cart.item_count).toBe(0);
  });

  it("addItem() adds product to cart", () => {
    const cart = cartService.addItem("user-2", "prod-1", 2);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].quantity).toBe(2);
    expect(cart.total).toBe(20.00);
    expect(cart.item_count).toBe(2);
  });

  it("addItem() accumulates quantity for same product", () => {
    cartService.addItem("user-3", "prod-1", 2);
    const cart = cartService.addItem("user-3", "prod-1", 1);
    expect(cart.items[0].quantity).toBe(3);
  });

  it("addItem() throws when exceeding stock", () => {
    expect(() => cartService.addItem("user-4", "prod-1", 99)).toThrow(AppError);
  });

  it("addItem() throws for unknown product", () => {
    expect(() => cartService.addItem("user-5", "unknown", 1)).toThrow(AppError);
  });

  it("updateItem() with 0 removes the item", () => {
    cartService.addItem("user-6", "prod-1", 2);
    const cart = cartService.updateItem("user-6", "prod-1", 0);
    expect(cart.items).toHaveLength(0);
  });

  it("removeItem() removes a specific item", () => {
    cartService.addItem("user-7", "prod-1", 1);
    const cart = cartService.removeItem("user-7", "prod-1");
    expect(cart.items).toHaveLength(0);
  });

  it("clearCart() empties the cart", () => {
    cartService.addItem("user-8", "prod-1", 1);
    cartService.clearCart("user-8");
    const cart = cartService.getCart("user-8");
    expect(cart.items).toHaveLength(0);
  });

  it("checkoutCart() returns snapshot and clears cart", () => {
    cartService.addItem("user-9", "prod-1", 3);
    const snapshot = cartService.checkoutCart("user-9");
    expect(snapshot).toHaveLength(1);
    expect(snapshot[0].quantity).toBe(3);
    const afterCart = cartService.getCart("user-9");
    expect(afterCart.items).toHaveLength(0);
  });
});
