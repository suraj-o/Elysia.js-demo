import { ProductRepository } from "@/modules/products/repository/product.repository";
import { AppError } from "@/common/utils/errors";
import type { Cart, CartItem } from "../model/cart.model";

// ── In-memory cart store (swap for Redis in production) ──────────────────────
// Keyed by userId → Cart
const cartStore = new Map<string, Map<string, CartItem>>();

function getOrCreate(userId: string): Map<string, CartItem> {
  if (!cartStore.has(userId)) cartStore.set(userId, new Map());
  return cartStore.get(userId)!;
}

function buildCart(userId: string, items: Map<string, CartItem>): Cart {
  const itemList = Array.from(items.values());
  const total = itemList.reduce((s, i) => s + i.subtotal, 0);
  return {
    user_id: userId,
    items: itemList,
    total: Math.round(total * 100) / 100,
    item_count: itemList.reduce((s, i) => s + i.quantity, 0),
    updated_at: new Date().toISOString(),
  };
}

export class CartService {
  private productRepo = new ProductRepository();

  getCart(userId: string): Cart {
    return buildCart(userId, getOrCreate(userId));
  }

  addItem(userId: string, productId: string, quantity: number): Cart {
    const product = this.productRepo.findById(productId);
    if (!product) throw AppError.notFound("Product");
    if (!product.is_active) throw AppError.badRequest("Product is unavailable");
    if (product.stock < quantity)
      throw AppError.badRequest(`Only ${product.stock} units available`);

    const items = getOrCreate(userId);
    const existing = items.get(productId);
    const newQty = (existing?.quantity ?? 0) + quantity;

    if (product.stock < newQty)
      throw AppError.badRequest(`Only ${product.stock} units available in total`);

    items.set(productId, {
      product_id: product.id,
      quantity: newQty,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      subtotal: Math.round(product.price * newQty * 100) / 100,
    });

    return buildCart(userId, items);
  }

  updateItem(userId: string, productId: string, quantity: number): Cart {
    const items = getOrCreate(userId);

    if (quantity === 0) {
      items.delete(productId);
      return buildCart(userId, items);
    }

    const product = this.productRepo.findById(productId);
    if (!product) throw AppError.notFound("Product");
    if (product.stock < quantity)
      throw AppError.badRequest(`Only ${product.stock} units available`);

    items.set(productId, {
      product_id: product.id,
      quantity,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      subtotal: Math.round(product.price * quantity * 100) / 100,
    });

    return buildCart(userId, items);
  }

  removeItem(userId: string, productId: string): Cart {
    const items = getOrCreate(userId);
    items.delete(productId);
    return buildCart(userId, items);
  }

  clearCart(userId: string): void {
    cartStore.delete(userId);
  }

  // Called after order placement to wipe cart
  checkoutCart(userId: string): Array<{ product_id: string; quantity: number }> {
    const items = getOrCreate(userId);
    const snapshot = Array.from(items.values()).map((i) => ({
      product_id: i.product_id,
      quantity: i.quantity,
    }));
    cartStore.delete(userId);
    return snapshot;
  }
}
