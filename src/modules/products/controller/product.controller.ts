import { Elysia } from "elysia";
import { ProductService } from "../service/product.service";
import {
  CreateProductDto,
  UpdateProductDto,
  ProductParamsDto,
  ProductQueryDto,
} from "../dto/product.dto";
import { authGuard, adminGuard } from "@/common/middleware/auth.middleware";
import { ok } from "@/common/types/api.types";

const productService = new ProductService();

export const productController = new Elysia({ prefix: "/products", tags: ["Products"] })

  // ── Public routes ──────────────────────────────────────────────────────────
  .get(
    "/",
    ({ query }) =>
      ok(
        productService.list(query.page, query.limit, {
          category: query.category,
          search: query.search,
          min_price: query.min_price,
          max_price: query.max_price,
          in_stock: query.in_stock,
        })
      ),
    {
      query: ProductQueryDto,
      detail: {
        summary: "List products with filters & pagination",
        tags: ["Products"],
      },
    }
  )

  .get("/categories", () => ok(productService.getCategories()), {
    detail: { summary: "Get all product categories", tags: ["Products"] },
  })

  .get("/:id", ({ params }) => ok(productService.getById(params.id)), {
    params: ProductParamsDto,
    detail: { summary: "Get product by ID", tags: ["Products"] },
  })

  // ── Admin-only routes ──────────────────────────────────────────────────────
  .use(adminGuard)

  .post("/", ({ body }) => ok(productService.create(body), "Product created"), {
    body: CreateProductDto,
    detail: {
      summary: "Create product (admin)",
      security: [{ bearerAuth: [] }],
      tags: ["Products"],
    },
  })

  .patch(
    "/:id",
    ({ params, body }) => ok(productService.update(params.id, body), "Product updated"),
    {
      params: ProductParamsDto,
      body: UpdateProductDto,
      detail: {
        summary: "Update product (admin)",
        security: [{ bearerAuth: [] }],
        tags: ["Products"],
      },
    }
  )

  .delete(
    "/:id",
    ({ params, set }) => {
      productService.delete(params.id);
      set.status = 204;
    },
    {
      params: ProductParamsDto,
      detail: {
        summary: "Soft-delete product (admin)",
        security: [{ bearerAuth: [] }],
        tags: ["Products"],
      },
    }
  );
