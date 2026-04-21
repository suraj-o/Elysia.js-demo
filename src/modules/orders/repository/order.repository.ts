import { BaseRepository } from "@/common/utils/base.repository";
import type { Order, OrderItem, OrderWithItems } from "../model/order.model";

export class OrderRepository extends BaseRepository<Order> {
  protected table = "orders";

  findByIdWithItems(id: string): OrderWithItems | null {
    const order = this.findById(id);
    if (!order) return null;

    const items = this.db
      .query<OrderItem, [string]>("SELECT * FROM order_items WHERE order_id = ?")
      .all(id);

    return { ...order, items };
  }

  findByUserId(
    userId: string,
    page = 1,
    limit = 20,
    status?: string
  ): { rows: OrderWithItems[]; total: number } {
    const conditions = ["o.user_id = ?"];
    const params: unknown[] = [userId];

    if (status) { conditions.push("o.status = ?"); params.push(status); }

    const where = `WHERE ${conditions.join(" AND ")}`;
    const offset = (page - 1) * limit;

    const orders = this.db
      .query<Order, unknown[]>(
        `SELECT * FROM orders o ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
      )
      .all([...params, limit, offset]);

    const { total } = this.db
      .query<{ total: number }, unknown[]>(
        `SELECT COUNT(*) as total FROM orders o ${where}`
      )
      .get(params)!;

    const rows = orders.map((o) => {
      const items = this.db
        .query<OrderItem, [string]>("SELECT * FROM order_items WHERE order_id = ?")
        .all(o.id);
      return { ...o, items };
    });

    return { rows, total };
  }

  findAllWithFilters(
    page = 1,
    limit = 20,
    status?: string
  ): { rows: OrderWithItems[]; total: number } {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status) { conditions.push("status = ?"); params.push(status); }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (page - 1) * limit;

    const orders = this.db
      .query<Order, unknown[]>(
        `SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
      )
      .all([...params, limit, offset]);

    const { total } = this.db
      .query<{ total: number }, unknown[]>(
        `SELECT COUNT(*) as total FROM orders ${where}`
      )
      .get(params)!;

    const rows = orders.map((o) => {
      const items = this.db
        .query<OrderItem, [string]>("SELECT * FROM order_items WHERE order_id = ?")
        .all(o.id);
      return { ...o, items };
    });

    return { rows, total };
  }

  createWithItems(data: {
    userId: string;
    shippingAddress: string;
    totalAmount: number;
    items: Array<{ productId: string; quantity: number; unitPrice: number }>;
  }): OrderWithItems {
    const orderId = this.generateId();

    // Use a transaction so order + items are atomic
    const insertOrder = this.db.prepare(
      `INSERT INTO orders (id, user_id, status, total_amount, shipping_address)
       VALUES (?, ?, 'pending', ?, ?)`
    );
    const insertItem = this.db.prepare(
      `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price)
       VALUES (?, ?, ?, ?, ?)`
    );

    const tx = this.db.transaction(() => {
      insertOrder.run(orderId, data.userId, data.totalAmount, data.shippingAddress);
      for (const item of data.items) {
        insertItem.run(this.generateId(), orderId, item.productId, item.quantity, item.unitPrice);
      }
    });

    tx();
    return this.findByIdWithItems(orderId)!;
  }

  updateStatus(id: string, status: string): Order | null {
    this.db.run(
      "UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?",
      [status, id]
    );
    return this.findById(id);
  }
}
