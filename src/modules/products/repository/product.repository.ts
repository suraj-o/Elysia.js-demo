import { BaseRepository } from "@/common/utils/base.repository";
import type { Product } from "../model/product.model";

export interface ProductFilters {
  category?: string;
  search?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
}

export class ProductRepository extends BaseRepository<Product> {
  protected table = "products";

  findWithFilters(
    page = 1,
    limit = 20,
    filters: ProductFilters = {}
  ): { rows: Product[]; total: number } {
    const conditions: string[] = ["is_active = 1"];
    const params: unknown[] = [];

    if (filters.category) {
      conditions.push("category = ?");
      params.push(filters.category);
    }
    if (filters.search) {
      conditions.push("(name LIKE ? OR description LIKE ?)");
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }
    if (filters.min_price !== undefined) {
      conditions.push("price >= ?");
      params.push(filters.min_price);
    }
    if (filters.max_price !== undefined) {
      conditions.push("price <= ?");
      params.push(filters.max_price);
    }
    if (filters.in_stock) {
      conditions.push("stock > 0");
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (page - 1) * limit;

    const rows = this.db
      .query<Product, unknown[]>(`SELECT * FROM products ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all([...params, limit, offset]);

    const { total } = this.db
      .query<{ total: number }, unknown[]>(`SELECT COUNT(*) as total FROM products ${where}`)
      .get(params)!;

    return { rows, total };
  }

  create(data: {
    name: string;
    description?: string;
    price: number;
    stock: number;
    category: string;
    image_url?: string;
  }): Product {
    const id = this.generateId();
    this.db.run(
      `INSERT INTO products (id, name, description, price, stock, category, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, data.name, data.description ?? null, data.price, data.stock, data.category, data.image_url ?? null]
    );
    return this.findById(id)!;
  }

  update(
    id: string,
    data: Partial<{
      name: string;
      description: string;
      price: number;
      stock: number;
      category: string;
      image_url: string;
      is_active: boolean;
    }>
  ): Product | null {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined)        { fields.push("name = ?");        values.push(data.name); }
    if (data.description !== undefined) { fields.push("description = ?"); values.push(data.description); }
    if (data.price !== undefined)       { fields.push("price = ?");       values.push(data.price); }
    if (data.stock !== undefined)       { fields.push("stock = ?");       values.push(data.stock); }
    if (data.category !== undefined)    { fields.push("category = ?");    values.push(data.category); }
    if (data.image_url !== undefined)   { fields.push("image_url = ?");   values.push(data.image_url); }
    if (data.is_active !== undefined)   { fields.push("is_active = ?");   values.push(data.is_active ? 1 : 0); }

    if (!fields.length) return this.findById(id);

    fields.push("updated_at = datetime('now')");
    values.push(id);

    this.db.run(`UPDATE products SET ${fields.join(", ")} WHERE id = ?`, values);
    return this.findById(id);
  }

  decrementStock(id: string, quantity: number): void {
    this.db.run(
      "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
      [quantity, id, quantity]
    );
  }

  getCategories(): string[] {
    const rows = this.db
      .query<{ category: string }, []>("SELECT DISTINCT category FROM products WHERE is_active = 1")
      .all();
    return rows.map((r) => r.category);
  }
}
