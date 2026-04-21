import { OrderRepository } from "../repository/order.repository";
import { ProductRepository } from "@/modules/products/repository/product.repository";
import { AppError } from "@/common/utils/errors";
import { paginate, type PaginatedResult } from "@/common/types/api.types";
import { config } from "@/config/env";
import type { OrderWithItems, OrderStatus } from "../model/order.model";
import { getDb } from "@/config/database";

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending:   ["confirmed", "cancelled"],
  confirmed: ["shipped",   "cancelled"],
  shipped:   ["delivered"],
  delivered: [],
  cancelled: [],
};

export class OrderService {
  private repo = new OrderRepository();
  private productRepo = new ProductRepository();

  async createOrder(
    userId: string,
    shippingAddress: string,
    items: Array<{ product_id: string; quantity: number }>
  ): Promise<OrderWithItems> {
    // Validate all products exist and have enough stock
    const enriched: Array<{ productId: string; quantity: number; unitPrice: number }> = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = this.productRepo.findById(item.product_id);
      if (!product) throw AppError.badRequest(`Product not found: ${item.product_id}`);
      if (!product.is_active) throw AppError.badRequest(`Product unavailable: ${product.name}`);
      if (product.stock < item.quantity)
        throw AppError.badRequest(
          `Insufficient stock for "${product.name}" — available: ${product.stock}`
        );

      enriched.push({
        productId: product.id,
        quantity: item.quantity,
        unitPrice: product.price,
      });
      totalAmount += product.price * item.quantity;
    }

    // Decrement stock for each item atomically
    const db = getDb();
    const decrement = db.prepare(
      "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?"
    );
    const decrementAll = db.transaction(() => {
      for (const item of enriched) {
        const result = decrement.run(item.quantity, item.productId, item.quantity);
        if (result.changes === 0)
          throw AppError.conflict(`Stock changed during checkout for product ${item.productId}`);
      }
    });
    decrementAll();

    return this.repo.createWithItems({
      userId,
      shippingAddress,
      totalAmount: Math.round(totalAmount * 100) / 100,
      items: enriched,
    });
  }

  getOrder(id: string, userId: string, isAdmin: boolean): OrderWithItems {
    const order = this.repo.findByIdWithItems(id);
    if (!order) throw AppError.notFound("Order");
    if (!isAdmin && order.user_id !== userId) throw AppError.forbidden();
    return order;
  }

  listMyOrders(
    userId: string,
    page = 1,
    limit = config.pagination.defaultPageSize,
    status?: string
  ): PaginatedResult<OrderWithItems> {
    const safe = Math.min(limit, config.pagination.maxPageSize);
    const { rows, total } = this.repo.findByUserId(userId, page, safe, status);
    return paginate(rows, total, page, safe);
  }

  listAllOrders(
    page = 1,
    limit = config.pagination.defaultPageSize,
    status?: string
  ): PaginatedResult<OrderWithItems> {
    const safe = Math.min(limit, config.pagination.maxPageSize);
    const { rows, total } = this.repo.findAllWithFilters(page, safe, status);
    return paginate(rows, total, page, safe);
  }

  updateStatus(id: string, newStatus: OrderStatus): OrderWithItems {
    const order = this.repo.findByIdWithItems(id);
    if (!order) throw AppError.notFound("Order");

    const allowed = VALID_TRANSITIONS[order.status as OrderStatus];
    if (!allowed.includes(newStatus)) {
      throw AppError.badRequest(
        `Cannot transition from "${order.status}" to "${newStatus}"`
      );
    }

    this.repo.updateStatus(id, newStatus);
    return this.repo.findByIdWithItems(id)!;
  }

  cancelOrder(id: string, userId: string, isAdmin: boolean): OrderWithItems {
    const order = this.repo.findByIdWithItems(id);
    if (!order) throw AppError.notFound("Order");
    if (!isAdmin && order.user_id !== userId) throw AppError.forbidden();

    if (!VALID_TRANSITIONS[order.status as OrderStatus].includes("cancelled")) {
      throw AppError.badRequest(`Order in "${order.status}" status cannot be cancelled`);
    }

    // Restore stock on cancellation
    const db = getDb();
    const restore = db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
    const restoreAll = db.transaction(() => {
      for (const item of order.items) {
        restore.run(item.quantity, item.product_id);
      }
    });
    restoreAll();

    this.repo.updateStatus(id, "cancelled");
    return this.repo.findByIdWithItems(id)!;
  }
}
