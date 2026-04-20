import { ProductRepository } from "../repository/product.repository";
import { toProductView, type ProductView } from "../model/product.model";
import { AppError } from "@/common/utils/errors";
import { paginate, type PaginatedResult } from "@/common/types/api.types";
import { config } from "@/config/env";
import type { ProductFilters } from "../repository/product.repository";

export class ProductService {
  private repo = new ProductRepository();

  list(
    page = 1,
    limit = config.pagination.defaultPageSize,
    filters: ProductFilters = {}
  ): PaginatedResult<ProductView> {
    const safe = Math.min(limit, config.pagination.maxPageSize);
    const { rows, total } = this.repo.findWithFilters(page, safe, filters);
    return paginate(rows.map(toProductView), total, page, safe);
  }

  getById(id: string): ProductView {
    const p = this.repo.findById(id);
    if (!p) throw AppError.notFound("Product");
    return toProductView(p);
  }

  create(data: {
    name: string;
    description?: string;
    price: number;
    stock: number;
    category: string;
    image_url?: string;
  }): ProductView {
    const product = this.repo.create(data);
    return toProductView(product);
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
  ): ProductView {
    if (!this.repo.exists(id)) throw AppError.notFound("Product");
    const updated = this.repo.update(id, data);
    return toProductView(updated!);
  }

  delete(id: string): void {
    if (!this.repo.exists(id)) throw AppError.notFound("Product");
    // Soft delete — set is_active = false
    this.repo.update(id, { is_active: false });
  }

  getCategories(): string[] {
    return this.repo.getCategories();
  }
}
