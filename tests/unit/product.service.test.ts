import { describe, it, expect, beforeEach, mock } from "bun:test";
import { ProductService } from "@/modules/products/service/product.service";
import { AppError } from "@/common/utils/errors";

const makeProduct = (overrides = {}) => ({
  id: "prod-1",
  name: "Test Product",
  description: "A test product",
  price: 99.99,
  stock: 10,
  category: "electronics",
  image_url: null,
  is_active: 1,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

const mockRepo = {
  findWithFilters: mock(() => ({ rows: [makeProduct()], total: 1 })),
  findById: mock((id: string) => (id === "prod-1" ? makeProduct() : null)),
  create: mock(() => makeProduct()),
  update: mock(() => makeProduct({ name: "Updated" })),
  exists: mock((id: string) => id === "prod-1"),
  delete: mock(() => true),
  getCategories: mock(() => ["electronics", "footwear"]),
};

const productService = new ProductService();
(productService as any).repo = mockRepo;

describe("ProductService", () => {
  beforeEach(() => {
    Object.values(mockRepo).forEach((fn) => (fn as any).mockClear?.());
  });

  describe("list()", () => {
    it("returns paginated products with boolean is_active", () => {
      const result = productService.list(1, 10);
      expect(result.data[0].is_active).toBe(true); // converted from SQLite 1
      expect(result.meta.total).toBe(1);
    });
  });

  describe("getById()", () => {
    it("returns product view", () => {
      const p = productService.getById("prod-1");
      expect(p.id).toBe("prod-1");
      expect(typeof p.is_active).toBe("boolean");
    });

    it("throws 404 for missing product", () => {
      expect(() => productService.getById("missing")).toThrow(AppError);
    });
  });

  describe("create()", () => {
    it("creates and returns product view", () => {
      const p = productService.create({
        name: "New Prod",
        price: 9.99,
        stock: 5,
        category: "sports",
      });
      expect(p.name).toBe("Test Product"); // mock returns fixed product
      expect(mockRepo.create).toHaveBeenCalledTimes(1);
    });
  });

  describe("getCategories()", () => {
    it("returns list of categories", () => {
      const cats = productService.getCategories();
      expect(cats).toContain("electronics");
    });
  });
});
